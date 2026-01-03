
const userType = ['WHOLESALER', 'RETAILER']

function isValidUserType(user_type) {

    if(userType.includes(user_type)) {
        return true;
    }
    return false;
}

module.exports = {
    userType,
    isValidUserType
  };