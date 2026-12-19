const path = require('path');
const mysql = require(path.join(process.cwd(), 'node_modules', 'mysql2', 'promise'));

async function inspectStudentNames() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  const [alunos] = await connection.query('SELECT matricula, nome, turmaNome FROM alunos ORDER BY matricula ASC');
  console.log(`Total de alunos no MySQL: ${alunos.length}`);
  alunos.forEach((a, i) => {
    console.log(`${(i+1).toString().padStart(2, ' ')}. [${a.matricula}] ${a.nome} (${a.turmaNome})`);
  });

  await connection.end();
}

inspectStudentNames().catch(console.error);
