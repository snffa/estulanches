import {randomUUID} from 'node:crypto';
const seed=[
 ['pao','Pão de queijo','Salgados','Quentinho, crocante e feito para o intervalo.',450],
 ['misto','Misto quente','Salgados','Pão tostado, queijo e presunto.',850],
 ['coxinha','Coxinha de frango','Salgados','Massa dourada com recheio de frango.',650],
 ['bolo','Bolo de chocolate','Doces','Fatia de bolo caseiro com cobertura.',700],
 ['suco','Suco de laranja','Bebidas','Suco de laranja, copo de 300 ml.',600],
 ['agua','Água mineral','Bebidas','Garrafa de 500 ml.',300]
];
export async function openDatabase({postgres=false,filename=':memory:'}={}) {
 let query, close;
 if(postgres){
   const {Pool}=await import('pg'); const pool=new Pool({max:10,connectionTimeoutMillis:5000,idleTimeoutMillis:30000});
   pool.on('error',err=>console.error('Conexão ociosa do banco:',err.message));
   query=async(sql,args=[])=>{const r=await pool.query(sql,args);return {rows:r.rows,changes:r.rowCount};}; close=()=>pool.end();
 }else{
   const {DatabaseSync}=await import('node:sqlite'); const db=new DatabaseSync(filename);
   query=async(sql,args=[])=>{const ordered=[];const rewritten=sql.replace(/\$(\d+)/g,(_,n)=>{ordered.push(args[Number(n)-1]);return '?';});const stmt=db.prepare(rewritten);return /^(SELECT|WITH)\b/i.test(sql.trim())?{rows:stmt.all(...ordered)}:{changes:stmt.run(...ordered).changes};};close=async()=>db.close();
 }
 try{
 await query('CREATE TABLE IF NOT EXISTS menu (id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL, price INTEGER NOT NULL CHECK (price > 0), active INTEGER NOT NULL CHECK (active IN (0,1)) )');
 await query("CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, customer TEXT NOT NULL, items TEXT NOT NULL, total INTEGER NOT NULL CHECK (total > 0), status TEXT NOT NULL CHECK (status IN ('Recebido','Em preparo','Pronto','Entregue','Cancelado')), created_at TEXT NOT NULL)");
 await query('CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at)');
 for(const item of seed) await query('INSERT INTO menu (id,name,category,description,price,active) VALUES ($1,$2,$3,$4,$5,1) ON CONFLICT(id) DO NOTHING',item);
 }catch(e){await close();throw e;}
 const format=r=>({...r,items:JSON.parse(r.items)});
 return {
  close, health:()=>query('SELECT 1 AS ok'),
  async menu(all=false){return (await query(`SELECT * FROM menu ${all?'':'WHERE active=1'} ORDER BY category,name`)).rows;},
  async createItem(i){const id=randomUUID();await query('INSERT INTO menu (id,name,category,description,price,active) VALUES ($1,$2,$3,$4,$5,$6)',[id,i.name,i.category,i.description,i.price,i.active]);return {id,...i};},
  async updateItem(id,i){const r=await query('UPDATE menu SET name=$1,category=$2,description=$3,price=$4,active=$5 WHERE id=$6',[i.name,i.category,i.description,i.price,i.active,id]);return r.changes?{id,...i}:null;},
  async createOrder(customer,lines,total){const order={id:randomUUID(),customer,items:lines,total,status:'Recebido',created_at:new Date().toISOString()};await query('INSERT INTO orders (id,customer,items,total,status,created_at) VALUES ($1,$2,$3,$4,$5,$6)',[order.id,customer,JSON.stringify(lines),total,order.status,order.created_at]);return order;},
  async order(id){const r=(await query('SELECT * FROM orders WHERE id=$1',[id])).rows[0];return r?format(r):null;},
  async orders(){return (await query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200')).rows.map(format);},
  async setStatus(id,from,to){const r=await query('UPDATE orders SET status=$1 WHERE id=$2 AND status=$3',[to,id,from]);return !!r.changes;}
 };
}
