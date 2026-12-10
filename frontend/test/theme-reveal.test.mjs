import test from 'node:test'
import assert from 'node:assert/strict'
import {revealTheme} from '../src/utils/themeReveal.ts'

const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no});return {promise,resolve,reject}}
const settle=()=>new Promise(resolve=>setImmediate(resolve))
function browser(t,{reduced=false,unsupported=false,hidden=false}={}){
  const previous={document:Object.getOwnPropertyDescriptor(globalThis,'document'),window:Object.getOwnPropertyDescriptor(globalThis,'window')}
  const transitions=[],animations=[]
  const root={dataset:{},animate(keyframes,options){const done=deferred();const animation={finished:done.promise,cancel(){done.reject(new Error('cancelled'))}};animations.push({keyframes,options,done,animation});return animation}}
  const document={documentElement:root,hidden,startViewTransition:unsupported?undefined:update=>{const ready=deferred(),done=deferred();const transition={ready:ready.promise,finished:done.promise,skipTransition(){ready.reject(new Error('skipped'));done.resolve()}};transitions.push({update,ready,done,transition});return transition}}
  Object.defineProperty(globalThis,'document',{configurable:true,value:document})
  Object.defineProperty(globalThis,'window',{configurable:true,value:{innerWidth:1200,innerHeight:800,matchMedia:()=>({matches:reduced})}})
  t.after(()=>{for(const key of ['document','window']){if(previous[key])Object.defineProperty(globalThis,key,previous[key]);else delete globalThis[key]}})
  return {root,transitions,animations,async begin(index=0){transitions[index].update();transitions[index].ready.resolve();await settle()},async finish(index=0){animations.at(-1)?.done.resolve();transitions[index].done.resolve();await settle()}}
}

test('reduced motion, hidden pages and unsupported browsers still change the theme immediately',async t=>{
  for(const settings of [{reduced:true},{unsupported:true},{hidden:true}])await t.test(JSON.stringify(settings),sub=>{
    const env=browser(sub,settings);let updates=0;const cancel=revealTheme(()=>updates++,{x:1100,y:44});assert.equal(updates,1);assert.equal(env.transitions.length,0);assert.equal(env.root.dataset.themeReveal,undefined);cancel()
  })
})
test('the actual new snapshot expands from the control and covers every viewport corner, then cleans up',async t=>{
  const env=browser(t);let updates=0;revealTheme(()=>updates++,{x:1100,y:44});assert.equal(updates,0)
  await env.begin();assert.equal(updates,1);assert.equal(env.animations.length,1)
  const {keyframes,options}=env.animations[0];assert.equal(options.pseudoElement,'::view-transition-new(root)');assert.equal(keyframes.clipPath[0],'circle(0px at 1100px 44px)')
  const radius=Number(keyframes.clipPath[1].match(/^circle\((\d+)px/)[1]);for(const [x,y] of [[0,0],[1200,0],[0,800],[1200,800]])assert.ok(radius>=Math.hypot(x-1100,y-44))
  env.animations[0].done.resolve();await settle();assert.ok(env.root.dataset.themeReveal,'Keep default crossfades disabled until native snapshots are removed')
  env.transitions[0].done.resolve();await settle();assert.equal(env.root.dataset.themeReveal,undefined)
})
test('rapid replacement cannot apply a cancelled theme or clear the newer reveal',async t=>{
  const env=browser(t);const updates=[];const cancel=revealTheme(()=>updates.push('light'));cancel();revealTheme(()=>updates.push('dark'))
  const current=env.root.dataset.themeReveal;await settle();assert.equal(env.root.dataset.themeReveal,current)
  await env.begin(0);assert.deepEqual(updates,[])
  await env.begin(1);assert.deepEqual(updates,['dark']);await env.finish(1);assert.equal(env.root.dataset.themeReveal,undefined)
})
test('a failed native snapshot preserves the requested theme without a stranded overlay',async t=>{
  const env=browser(t);let updates=0;revealTheme(()=>updates++)
  env.transitions[0].ready.reject(new Error('snapshot unavailable'));await settle();assert.equal(updates,1);assert.equal(env.root.dataset.themeReveal,undefined)
})
