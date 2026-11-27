import dotenv from "dotenv";
import pkg from "pg";

dotenv.config();

const {Pool,types}=pkg;

// RETURN DATE COLUMNS (OID 1082) AS PLAIN  YYYY-MM-DD STRINGS INSTEAD OF JS DATE OBJECTS
// SO JSON SERLIALIZATION DOESN'T UTC-Shift the dates for clients in non-UTC timezones (e.g. EST, PST, etc.)

types.setTypeParser(1082,(val)=>val);

const pool=new Pool({
    connectionString:process.env.DATABASE_URL,
    ssl:{rejectUnauthorized:false},

})

pool.on('connect',()=>{
    console.log('Connected to the Neon Postgres database');
})

pool.on('error',(err)=>{
    console.error('Unexpected Postgres error',err);
    process.exit(-1);

})

export default pool;