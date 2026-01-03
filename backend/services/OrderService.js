const db = require('../database/NoSqlDB')
const log = require('../logger');
const config = require('../config');
const {redis, getKey, setKey} = require('../database/Redis');
const OrderState = require('../enums/OrderState');
const { postEndpoint } = require('../utils/ApiUtils');
const {clearCartProducts} = require('./InventoryService');


async function getOrderSummary(user_id) {
    let result = { success: false, message: "Error encountered while processing order summary." };
    let orderSummary = {}
    const cartKey = `cart:${user_id}`;
    const cart = await redis.hgetall(cartKey);
    orderSummary = await postEndpoint('dropsell_app.api.transaction.get_user_order_summary', {user_id: user_id, user_cart: cart})
    if(orderSummary.success) {
        result.success = true
        result.message = "Order Summary Generated"
        result.orderSummary = orderSummary.order_summary
        return result
    } 
    return result

}

async function placeOrder(user_id, user_cart) {

    let result = { success: false, message: "Error encountered while placing order." };
    const cartKey = `cart:${user_id}`;
    const cart = await redis.hgetall(cartKey);
    try {
        const orderData = await postEndpoint('dropsell_app.api.transaction.create_purchase_order', {user_id: user_id, user_cart: cart})
        console.log("Order Data:", orderData);
        if (orderData.success) {
            result.success = true
            result.message = "Order Placed"
            result.orderId = orderData.purchase_order_id
            // Clear cart after successful order placement
            await clearCartProducts(user_id);
            // clear order cache 
            const key = `orders:${user_id}:Pending`;
            await redis.del(key);

            return result
        }
        
        
    } catch (error) {
        log.error(`Error in placing order: ${error.message}`);
        result.success = false
        result.message = "Error encountered while placing order."
    } finally {
        return result
    }

}

async function getClientOrder(userId, orderState) {
    let result = { success: false, message: "Error encountered while fetching orders." };
    state = "Pending"
    if (orderState === OrderState.PENDING) {
        state = "Pending"
    } else if (orderState === OrderState.PROCESSING) {
        state = "Processing"
    } else if (orderState === OrderState.IN_TRANSIT) {
        state = "In Transit"
    } else if (orderState === OrderState.COMPLETED) {
        state = "Completed"
    } else if (orderState === OrderState.CANCELLED) {
        state = "Cancelled"
    }

    try {

        const key = `orders:${userId}:${state}`;
        const cachedOrders = await getKey(key);
        if (cachedOrders) {
            console.log("Fetched orders from cache:", cachedOrders);
            result.success = true
            result.message = "Orders Fetched from Cache"
            result.orders = cachedOrders
            return result
        }

        const orderData = await postEndpoint('dropsell_app.api.transaction.get_client_orders', {user_id: userId, status: state})
        await setKey(key, orderData.orders, 3600);

        if (orderData.success) {
            result.success = true
            result.message = "Orders Fetched"
            result.orders = orderData.orders
        }
    } catch (error) {
        log.error(`Error in fetching orders: ${error.message}`);
        result.success = false
        result.message = "Error encountered while fetching orders."
    } finally {
        return result
    }
}

async function getClientOrderCartProducts(userId, orderId) {
    let result = { success: false, message: "Error encountered while fetching order cart products." };
    try {

        const key = `order_cart_products:${orderId}`;
        const cachedCartProducts = await getKey(key);
        if (cachedCartProducts) {
            result.success = true
            result.message = "Order Cart Products Fetched from Cache"
            result.cart = cachedCartProducts.cart
            return result
        }

        const cartProductsData = await postEndpoint('dropsell_app.api.transaction.get_order_cart_products', {user_id: userId, order_id: orderId})
 
        if (cartProductsData.success) {
            result.success = true
            result.message = "Order Cart Products Fetched"
            result.cart = cartProductsData.cart
            await setKey(key, cartProductsData, 3600);
        }
    } catch (error) {
        log.error(`Error in fetching order cart products: ${error.message}`);
        result.success = false
        result.message = "Error encountered while fetching order cart products."
    } finally {
        return result
    }
}

module.exports = {getOrderSummary, placeOrder, getClientOrder, getClientOrderCartProducts}