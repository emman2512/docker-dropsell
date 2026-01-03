// config.js
module.exports = {
    //server config
    port:5555,
    //mongodb config
    mongoDBConfig: {
      url: 'mongodb://your_admin:your_password@192.168.100.100:27117,192.168.100.100:27118/?authMechanism=DEFAULT',
      database: 'dropsell',
    },
    //redis config
    redisSetup: 'single', //options: 'single', 'cluster'
    redisClusters:[{ host: "192.168.100.100", port: 7000 },
  { host: "192.168.100.100", port: 7001 },
  { host: "192.168.100.100", port: 7002 },
  { host: "192.168.100.100", port: 7003 },
  { host: "192.168.100.100", port: 7004 },
  { host: "192.168.100.100", port: 7005 }],
    redisHost: { host: process.env.REDIS_HOST, port: process.env.REDIS_HOST_PORT || 6379 },
    dropsellAppServer:'http://192.168.100.100:9999',
    dropsellAppServerApiKey: '84ee2351261e633',
    dropsellAppServerApiSecret: '5af064243dafa22',
    //jwt token config
    tokenKey:")2a+iMBK08(nmEl3asd~<ab",
    tokenDuration:'12hr',
    secure:false,
  };