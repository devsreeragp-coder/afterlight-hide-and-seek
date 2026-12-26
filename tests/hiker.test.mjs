import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {createAvatar} from '../game/avatar.mjs';
import {wardrobeHTML} from '../game/features.mjs';

test('hiker textures load from local assets and keep each triangle on the correct surface',()=>{
 for(const asset of ['hiker','trail']){
  const src=readFileSync('public/avatars/'+asset+'21.webp');
  assert.equal(src.toString('ascii',8,12),'WEBP')
 }
 const hiker=createAvatar(T);
 for(let hair=0;hair<4;hair++){
  hiker.setAppearance({hair,skin:hair,jacket:hair+1});
  const m=hiker.root.children[0].geometry,uv=m.attributes.portraitUV;
  assert.equal(uv.count,m.attributes.position.count);
  const kinds=new Set();
  for(let i=0;i<uv.count;i++){
   const k=uv.getW(i);kinds.add(k);
   assert.ok(uv.getX(i)>=0&&uv.getX(i)<=1);
   assert.ok(uv.getY(i)>=0&&uv.getY(i)<=1);
   assert.ok(uv.getZ(i)>=0&&uv.getZ(i)<=1);
   if(k===1)assert.ok(uv.getY(i)<.5);
   if(k>1)assert.ok(uv.getY(i)>.5)
  }
  assert.equal(kinds.size,6);
  const idx=m.index.array;
  for(let i=0;i<idx.length;i+=3){
   assert.equal(uv.getW(idx[i]),uv.getW(idx[i+1]));
   assert.equal(uv.getW(idx[i]),uv.getW(idx[i+2]))
  }
 }
 hiker.dispose()
});

test('character customization includes all three inspection angles and the existing palettes',()=>{
 const html=wardrobeHTML({skin:1,hair:2,jacket:3});
 assert.match(html,/data-shot="face" aria-pressed="true"/);
 assert.match(html,/data-shot="outfit"/);
 assert.match(html,/data-shot="pack"/);
 assert.equal(html.match(/data-a="swatch"/g).length,15)
});
