import mysql from 'mysql2/promise';

// Pool de conexão único reutilizável no Next.js
declare global {
  var _mysqlPool: mysql.Pool | undefined;
}

function envObrigatoria(nome: string): string {
  const valor = process.env[nome];
  if (!valor) {
    throw new Error(`Variável de ambiente ${nome} não configurada (defina em .env.local ou no painel da hospedagem).`);
  }
  return valor;
}

const getPool = (): mysql.Pool => {
  if (!global._mysqlPool) {
    global._mysqlPool = mysql.createPool({
      host: envObrigatoria('DB_HOST'),
      port: Number(process.env.DB_PORT) || 3306,
      user: envObrigatoria('DB_USER'),
      password: envObrigatoria('DB_PASSWORD'),
      database: envObrigatoria('DB_NAME'),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
    });
  }
  return global._mysqlPool;
};


export async function query<T = unknown>(sql: string, params: unknown[] = []): Promise<T> {
  const connection = await getPool().getConnection();
  try {
    const [results] = await connection.query(sql, params);
    return results as T;
  } finally {
    connection.release();
  }
}
