import {test} from 'node:test';import assert from 'node:assert/strict';import {validateItem,validateOrder,priceOrder,canTransition} from '../src/domain.js';
test('pedido válido normaliza nome e ignora preço enviado',()=>assert.deepEqual(validateOrder({customer:' Pedro ',items:[{id:'pao',quantity:2,price:1}]}),{customer:'Pedro',items:[{id:'pao',quantity:2}]}));
test('rejeita pedido vazio, quantidade negativa e IDs repetidos',()=>{for(const items of [[],[{id:'pao',quantity:-1}],[{id:'pao',quantity:1},{id:'pao',quantity:1}]])assert.throws(()=>validateOrder({customer:'Pedro',items}));});
test('calcula preço real em centavos',()=>assert.equal(priceOrder([{id:'a',quantity:3}],[{id:'a',name:'A',price:450,active:1}]).total,1350));
test('rejeita produto indisponível',()=>assert.throws(()=>priceOrder([{id:'a',quantity:1}],[{id:'a',active:0}]),{status:409}));
test('valida item e rejeita preço fracionário',()=>{const i={name:'Suco',category:'Bebidas',description:'Natural',price:550,active:true};assert.equal(validateItem(i).active,1);assert.throws(()=>validateItem({...i,price:5.5}));});
test('permite somente transições válidas',()=>{assert.equal(canTransition('Recebido','Em preparo'),true);assert.equal(canTransition('Recebido','Entregue'),false);assert.equal(canTransition('Entregue','Cancelado'),false);});
