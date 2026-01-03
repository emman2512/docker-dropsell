const socketIO = require('socket.io');
const encryptionUtils = require('../utils/EncryptionUtils')
const InventoryService = require('../services/InventoryService')

async function checkSocketAuth(socket) {
    const token = socket.handshake.query.token;
    const tokenData = await encryptionUtils.verifyToken(token)
    if (!token || tokenData === undefined) {
        socket.emit('client-no-auth', 'Authentication Error');
    }
    return tokenData
}


function ClientRealTimeRoutes(server, io) {

    io.of('/client-socket').use(async (socket, next) => {
        const client_data = await checkSocketAuth(socket);
        next();
    });

    io.of('/client-socket').on('connection', async (socket) => {
        const token = socket.handshake.query.token;
        console.log(`Client connected [id=${socket.id}] with token: ${token}`);
        socket.on('request_query_products_by_category', async (data) => 
            {
                const userData = await encryptionUtils.getTokenValue(data.AuthToken);
                let result = {};
                result.products = await InventoryService.getProductsByCategoryStructured(data.Category);
                result.userCart = await InventoryService.getRawUserCart(userData.client_id);
                socket.emit('response_query_products_by_category', result);
                
            }
        )

        socket.on('request_query_products_by_search_string', async (data) =>{

            const searchString = data.SearchString;
            const userData = await encryptionUtils.getTokenValue(data.AuthToken);
            let result = await InventoryService.searchProducts(searchString, userData.client_id);
            result.userCart = await InventoryService.getRawUserCart(userData.client_id);
            socket.emit('response_query_products_by_search_string', result);
        })

        socket.on('request_update_user_cart', async (data) => {
            const userData = await encryptionUtils.getTokenValue(data.AuthToken);
            const result = await InventoryService.addToCartProduct(data.ProductId, userData.client_id, data.Quantity);
            socket.emit('response_update_user_cart', result);
        })

    });
    return io;
}



module.exports = ClientRealTimeRoutes;