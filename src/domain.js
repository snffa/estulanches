export class InputError extends Error { constructor(message, status=400) { super(message); this.status=status; } }
export const statuses = ['Recebido','Em preparo','Pronto','Entregue','Cancelado'];
export function text(value, label, max=80) {
  if(typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new InputError(`${label} inválido.`);
  return value.trim();
}
export function validateItem(body) {
  const name=text(body.name,'Nome'); const category=text(body.category,'Categoria',40);
  const description=text(body.description,'Descrição',180);
  if(!Number.isSafeInteger(body.price) || body.price < 1 || body.price > 100000) throw new InputError('Preço inválido (em centavos).');
  if(typeof body.active !== 'boolean') throw new InputError('Disponibilidade inválida.');
  return {name,category,description,price:body.price,active:body.active?1:0};
}
export function validateOrder(body) {
  const customer=text(body.customer,'Nome',60);
  if(!Array.isArray(body.items)||body.items.length===0||body.items.length>20) throw new InputError('Selecione de 1 a 20 itens diferentes.');
  const ids=new Set(); let count=0;
  const items=body.items.map(i=>{
    if(!i || typeof i.id !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(i.id)||!Number.isInteger(i.quantity)||i.quantity<1||i.quantity>20||ids.has(i.id)) throw new InputError('Item ou quantidade inválida.');
    ids.add(i.id); count+=i.quantity; return {id:i.id,quantity:i.quantity};
  });
  if(count>50) throw new InputError('Limite de 50 unidades por pedido.');
  return {customer,items};
}
export function priceOrder(items, menu) {
  const byId=new Map(menu.map(i=>[i.id,i]));
  const lines=items.map(({id,quantity})=>{
    const item=byId.get(id); if(!item||!item.active) throw new InputError('Um item não está mais disponível.',409);
    return {id,name:item.name,price:item.price,quantity,subtotal:item.price*quantity};
  });
  return {lines,total:lines.reduce((n,i)=>n+i.subtotal,0)};
}
export function canTransition(from,to) {
  return ({'Recebido':['Em preparo','Cancelado'],'Em preparo':['Pronto','Cancelado'],'Pronto':['Entregue'],'Entregue':[],'Cancelado':[]}[from]||[]).includes(to);
}
