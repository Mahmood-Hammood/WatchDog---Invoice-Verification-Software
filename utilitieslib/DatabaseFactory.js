const Database = require('./Database')

module.exports = class DatabaseFactory {

	static _database = undefined;

	/**
	 * @description if databasePool=true getDatabase returns always the same instance
	 * and the database connection is constantly active.
	 * Otherwise a new Database instance is created where the connection is opend/closed after each query.
	 * @param{boolean} [databasePool=true]
	 */
	static getDatabase(databasePool = true) {

		if (databasePool) {
			if (DatabaseFactory._database instanceof Database) {
				return DatabaseFactory._database
			}
		}

		var config = {
			host: process.env.CC_DB_HOST,
			user: process.env.CC_DB_USER,
			password: process.env.CC_DB_PW,
			database: process.env.CC_DB_DB,
			port: 5432,
			ssl: true,
		};

		let database = new Database(config, databasePool)

		if(databasePool){
			DatabaseFactory._database = database
		}

		return database
	}
}