const {postEndpoint} = require('../utils/ApiUtils');

async function validateUser(username, password) {
    //validate user login
    var response = {
        success:false,
        message:"Login Failed"
    }

    const loginResults = await postEndpoint('dropsell_app.api.login.dropsell_client_login', {username: username, password: password})
    if (loginResults.success) {
        response.success = true
        response.message = "Login Successful"
        response.user = loginResults.user_data

    } else {
        response.success = false
        response.message = "Wrong Password"

    }

    return response

}

module.exports = { validateUser }