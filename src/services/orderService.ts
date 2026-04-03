import { SupabaseService } from './supabaseService'
import type { Order, OrderItem, UserAddress, Product } from '@/types/models'
import type { Database } from '@/types/supabase.ts'
import { UserAddressService } from './userAddressService'
import { ProductService } from './productService'
import { supabase } from '@/config/supabase.ts'

// ─── ROW TYPES ────────────────────────────────────────────────────────────────
type OrderRow       = Database['public']['Tables']['orders']['Row']
type OrderItemRow   = Database['public']['Tables']['order_items']['Row']
type UserAddressRow = Database['public']['Tables']['user_addresses']['Row']

// ─── MAPPERS ──────────────────────────────────────────────────────────────────

const mapOrderRowToModel = (
    row: OrderRow,
    items: OrderItem[],
    shippingAddress?: UserAddress,
    billingAddress?: UserAddress
): Order => ({
    id: row.id,
    userId: row.user_id,
    status: row.status as Order['status'],
    totalAmount: row.total_amount,
    items,
    shippingAddress: shippingAddress!,
    billingAddress: billingAddress!,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
})

const mapOrderItemRowToModel = (row: OrderItemRow, product?: Product): OrderItem => ({
    id: row.id,
    productId: row.product_id,
    quantity: row.quantity,
    price: row.price,
    product,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
})

const mapUserAddressRowToModel = (row: UserAddressRow): UserAddress => ({
    id: row.id,
    userId: row.user_id,
    type: (row.type as 'shipping' | 'billing') ?? 'shipping',
    address1: row.address1 ?? undefined,
    address2: row.address2 ?? undefined,
    city: row.city ?? undefined,
    state: row.state ?? undefined,
    zipcode: row.zipcode ?? undefined,
    isMain: row.is_main ?? undefined,
    countryCode: row.country_code ?? undefined,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
})

// ─── PAYLOAD ──────────────────────────────────────────────────────────────────

interface CreateOrderPayload {
    userId: string
    shippingAddressId?: string | null
    billingAddressId?: string | null
    items: Array<{ productId: string; quantity: number; price: number }>
}

// ─── SELECT FRAGMENT ──────────────────────────────────────────────────────────
// FK names confirmed from generated Database type Relationships.
const ORDER_SELECT = `
    *,
    order_items (*),
    shipping_address:user_addresses!orders_shipping_address_id_fkey (*),
    billing_address:user_addresses!orders_billing_address_id_fkey (*)
` as const

// ─── SERVICE ──────────────────────────────────────────────────────────────────

export class OrderService extends SupabaseService<OrderRow, 'orders'> {
    private userAddressService = new UserAddressService()
    private productService     = new ProductService()

    constructor() {
        super('orders')
    }

    // ── Private helpers ────────────────────────────────────────────────────────

    /**
     * Safe single-row fetch — maybeSingle() returns null instead of
     * throwing PGRST116 when no row is found.
     */
    private async fetchOrderRow(id: string) {
        const { data, error } = await supabase
            .from('orders')
            .select(ORDER_SELECT)
            .eq('id', id)
            .maybeSingle()

        if (error) {
            console.error(`[OrderService] fetchOrderRow failed id=${id}:`, error)
            throw error
        }
        return data
    }

    /**
     * Resolves product data for each order item.
     * Per-item errors are caught so one bad product won't crash the whole order.
     */
    private async buildItemsWithProducts(orderItems: OrderItemRow[]): Promise<OrderItem[]> {
        return Promise.all(
            orderItems.map(async (itemRow) => {
                try {
                    const product = await this.productService.getWithRelations(itemRow.product_id)
                    return mapOrderItemRowToModel(itemRow, product ?? undefined)
                } catch (err) {
                    console.warn(`[OrderService] Could not load product ${itemRow.product_id}:`, err)
                    return mapOrderItemRowToModel(itemRow, undefined)
                }
            })
        )
    }

    /**
     * Updates product stock via the SECURITY DEFINER RPC function.
     * This bypasses RLS so non-admin users can trigger stock changes
     * through the trusted DB function without direct UPDATE access.
     *
     * Generated type: Args: { p_delta: number; p_product_id: string }
     *
     * p_delta: negative to decrement (order placed), positive to restore (cancel)
     */
    private async rpcUpdateStock(productId: string, delta: number): Promise<void> {
        const { error } = await supabase.rpc('update_product_stock', {
            p_delta:      delta,       // ← order matches generated Args type
            p_product_id: productId,
        })

        if (error) {
            console.error(
                `[OrderService] rpcUpdateStock failed product=${productId} delta=${delta}:`,
                error
            )
            throw error
        }

        console.log(`[OrderService] Stock updated via RPC: product=${productId} delta=${delta}`)
    }

    // ── Public API ─────────────────────────────────────────────────────────────

    async getOrderWithRelations(id: string): Promise<Order | null> {
        try {
            const orderData = await this.fetchOrderRow(id)
            if (!orderData) return null

            const shippingAddress = orderData.shipping_address
                ? mapUserAddressRowToModel(orderData.shipping_address)
                : undefined

            const billingAddress = orderData.billing_address
                ? mapUserAddressRowToModel(orderData.billing_address)
                : undefined

            // Only throw if an ID was set but the join returned nothing (broken FK)
            if (orderData.shipping_address_id && !shippingAddress) {
                throw new Error(`Order ${id}: shipping address join failed for ${orderData.shipping_address_id}`)
            }
            if (orderData.billing_address_id && !billingAddress) {
                throw new Error(`Order ${id}: billing address join failed for ${orderData.billing_address_id}`)
            }

            const itemsWithProducts = await this.buildItemsWithProducts(orderData.order_items ?? [])

            return mapOrderRowToModel(orderData, itemsWithProducts, shippingAddress, billingAddress)
        } catch (error) {
            console.error('[OrderService] getOrderWithRelations error:', error)
            throw error
        }
    }

    async getOrdersByUser(
        userId: string,
        status?: Order['status'] | Order['status'][]
    ): Promise<Order[]> {
        try {
            let query = supabase
                .from('orders')
                .select(ORDER_SELECT)
                .eq('user_id', userId)
                .order('created_at', { ascending: false })

            if (status) {
                query = Array.isArray(status)
                    ? query.in('status', status)
                    : query.eq('status', status)
            }

            const { data, error } = await query
            if (error) throw error

            const orders = await Promise.all(
                (data ?? []).map(async (orderRow) => {
                    const shippingAddress = orderRow.shipping_address
                        ? mapUserAddressRowToModel(orderRow.shipping_address)
                        : undefined
                    const billingAddress = orderRow.billing_address
                        ? mapUserAddressRowToModel(orderRow.billing_address)
                        : undefined

                    if (!shippingAddress || !billingAddress) {
                        console.warn(`[OrderService] Order ${orderRow.id} missing address(es), skipping`)
                        return null
                    }

                    const itemsWithProducts = await this.buildItemsWithProducts(orderRow.order_items ?? [])
                    return mapOrderRowToModel(orderRow, itemsWithProducts, shippingAddress, billingAddress)
                })
            )

            return orders.filter((o): o is Order => o !== null)
        } catch (error) {
            console.error('[OrderService] getOrdersByUser error:', error)
            throw error
        }
    }

    async createOrder(orderData: CreateOrderPayload): Promise<Order> {
        try {
            // 1. Validate addresses
            if (orderData.shippingAddressId) {
                const addr = await this.userAddressService.getById(orderData.shippingAddressId)
                if (!addr) throw new Error(`Shipping address ${orderData.shippingAddressId} not found`)
            }
            if (orderData.billingAddressId) {
                const addr = await this.userAddressService.getById(orderData.billingAddressId)
                if (!addr) throw new Error(`Billing address ${orderData.billingAddressId} not found`)
            }

            // 2. Calculate total
            const totalAmount = orderData.items.reduce(
                (sum, item) => sum + item.price * item.quantity, 0
            )

            // 3. Insert order — .single() is safe here, we just inserted exactly 1 row
            const { data: order, error: orderError } = await supabase
                .from('orders')
                .insert({
                    user_id:             orderData.userId,
                    shipping_address_id: orderData.shippingAddressId ?? null,
                    billing_address_id:  orderData.billingAddressId  ?? null,
                    total_amount:        totalAmount,
                    status:              'pending',
                })
                .select()
                .single()

            if (orderError) {
                console.error('[OrderService] order insert error:', orderError)
                throw orderError
            }

            // 4. Insert order items
            const { error: itemsError } = await supabase
                .from('order_items')
                .insert(
                    orderData.items.map(item => ({
                        order_id:   order.id,
                        product_id: item.productId,
                        price:      item.price,
                        quantity:   item.quantity,
                    }))
                )

            if (itemsError) {
                console.error('[OrderService] order_items insert error:', itemsError)
                throw itemsError
            }

            // 5. Verify items were saved
            const { data: verifyItems, error: verifyError } = await supabase
                .from('order_items')
                .select('id')
                .eq('order_id', order.id)

            if (verifyError) throw verifyError

            if (!verifyItems || verifyItems.length !== orderData.items.length) {
                throw new Error(
                    `Order items mismatch: expected ${orderData.items.length}, got ${verifyItems?.length ?? 0}`
                )
            }

            // 6. Update stock via SECURITY DEFINER RPC (bypasses products RLS)
            await Promise.all(
                orderData.items.map(item =>
                    this.rpcUpdateStock(item.productId, -item.quantity)
                )
            )

            // 7. Return complete order
            const completeOrder = await this.getOrderWithRelations(order.id)
            if (!completeOrder) {
                throw new Error(`Failed to retrieve created order ${order.id}`)
            }

            return completeOrder
        } catch (error) {
            console.error('[OrderService] createOrder error:', error)
            throw error
        }
    }

    async updateOrderStatus(orderId: string, status: Order['status']): Promise<Order> {
        try {
            // Direct PATCH without .select()/.single() to avoid PGRST116
            const { error } = await supabase
                .from('orders')
                .update({ status, updated_at: new Date().toISOString() })
                .eq('id', orderId)

            if (error) throw error

            const completeOrder = await this.getOrderWithRelations(orderId)
            if (!completeOrder) throw new Error(`Failed to retrieve updated order ${orderId}`)

            return completeOrder
        } catch (error) {
            console.error('[OrderService] updateOrderStatus error:', error)
            throw error
        }
    }

    async cancelOrder(orderId: string): Promise<Order> {
        try {
            const order = await this.getOrderWithRelations(orderId)
            if (!order) throw new Error(`Order ${orderId} not found`)

            const cancelledOrder = await this.updateOrderStatus(orderId, 'cancelled')

            // Restore stock via RPC
            await Promise.all(
                order.items.map(item =>
                    this.rpcUpdateStock(item.productId, item.quantity)
                )
            )

            return cancelledOrder
        } catch (error) {
            console.error('[OrderService] cancelOrder error:', error)
            throw error
        }
    }

    async getOrderSummary(userId: string): Promise<{
        totalOrders: number
        totalSpent: number
        pendingOrders: number
        processingOrders: number
        recentOrders: Order[]
    }> {
        try {
            const orders = await this.getOrdersByUser(userId)
            return {
                totalOrders:      orders.length,
                totalSpent:       orders.reduce((s, o) => s + o.totalAmount, 0),
                pendingOrders:    orders.filter(o => o.status === 'pending').length,
                processingOrders: orders.filter(o => o.status === 'processing').length,
                recentOrders:     orders.slice(0, 5),
            }
        } catch (error) {
            console.error('[OrderService] getOrderSummary error:', error)
            throw error
        }
    }

    async searchOrders(userId: string, searchTerm: string, limit = 20): Promise<Order[]> {
        try {
            const { data, error } = await supabase
                .from('orders')
                .select(ORDER_SELECT)
                .eq('user_id', userId)
                .or(`id.ilike.%${searchTerm}%,status.ilike.%${searchTerm}%`)
                .limit(limit)
                .order('created_at', { ascending: false })

            if (error) throw error

            const orders = await Promise.all(
                (data ?? []).map(async (orderRow) => {
                    const shippingAddress = orderRow.shipping_address
                        ? mapUserAddressRowToModel(orderRow.shipping_address)
                        : undefined
                    const billingAddress = orderRow.billing_address
                        ? mapUserAddressRowToModel(orderRow.billing_address)
                        : undefined

                    if (!shippingAddress || !billingAddress) {
                        console.warn(`[OrderService] searchOrders: Order ${orderRow.id} missing address(es), skipping`)
                        return null
                    }

                    const itemsWithProducts = await this.buildItemsWithProducts(orderRow.order_items ?? [])
                    return mapOrderRowToModel(orderRow, itemsWithProducts, shippingAddress, billingAddress)
                })
            )

            return orders.filter((o): o is Order => o !== null)
        } catch (error) {
            console.error('[OrderService] searchOrders error:', error)
            throw error
        }
    }
}