"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.typeormOptions = typeormOptions;
function typeormOptions(schema, entities) {
    return {
        type: 'postgres',
        host: process.env.POSTGRES_HOST ?? 'localhost',
        port: Number(process.env.POSTGRES_PORT ?? 5432),
        username: process.env.POSTGRES_USER ?? 'shop',
        password: process.env.POSTGRES_PASSWORD ?? 'shop',
        database: process.env.POSTGRES_DB ?? 'shop',
        schema,
        entities,
        synchronize: process.env.DB_SYNC !== 'false',
        logging: false,
    };
}
