import '../src/base.css';
import '../src/style.css';
import { render } from 'solid-js/web';
import { createSignal,For,Show } from 'solid-js';
import { createGame } from '../src/game/createGame';
import { catalogue,initialPreview,walk } from '../src/testing/moments';
import { testPlanets,planetForms } from '../src/testing/routes';
import { msg } from '../src/locales/index';
import { Mini } from './mini';
import './mini-atlas.css';

const list=[
 ['membrane',1,'Замкнуть оболочку в нужный момент'],
 ['colony',2,'Провести импульс между клетками'],
 ['senses',3,'Распознать три сигнала'],
 ['rescue',3,'Вывести стаю из опасности'],
 ['lesson',3,'Передать маршрут детёнышу'],
 ['call',4,'Придумать сигнал для потомков'],
 ['meeting',5,'Выбрать место встречи'],
 ['answer',6,'Восстановить ритм предков'],
 ['reserve',7,'Распределить последние резервы']
].map(([id,episode,note])=>({id,episode,note,title:msg.trials[id]?.title??msg.tradition[id]}));
const forms=[...new Map(testPlanets().flatMap(planetForms).map(r=>[r.form,r])).values()];
const ways=['engineer','bio','eco','sym','nomad','info'];
const [form,pick]=createSignal(forms.find(r=>r.form==='iceSeal')??forms[0]);
const [way,path]=createSignal('engineer');
const [open,show]=createSignal(null);
const [record,update]=createSignal({});
const [warning,warn]=createSignal('');
let call;
function start(item){
  warn('');
  const entry=catalogue({episode:item.episode,route:form(),way:way(),project:'flight',ambition:0})
    .find(e=>e.moment.kind==='mini'&&e.moment.id===item.id);
  if(!entry){warn('На этом маршруте испытание недоступно. Выберите другую форму.');return}
  show({item,...entry});
  window.scrollTo(0,0);
}
function play({entry}){
  const {item,scenario,moment}=entry;
  const g=createGame(initialPreview(scenario),undefined,'normal',true);
  const wrapped={...g,finishTradition(action){
    if(action?.kind==='call'&&call)action=call;
    g.finishTradition(action);
  }};
  walk(wrapped,scenario,moment);
  const [result,set]=createSignal('');
  function done(text){
    if(text){update(prev=>({...prev,[item.id]:true}));set(text)}
    else show(null);
  }
  const game={...g,finishTrial(points){
    const gain=g.finishTrial(points);
    if(!points)show(null);
    return gain;
  },finishTradition(action){
    if(!action)return show(null);
    g.finishTradition(action);
    if(action.kind==='call')call=action;
    done(g.history().at(-1).text);
  }};
  const next=()=>start(list[(list.indexOf(item)+1)%list.length]);
  return <main class="game-shell demo">
    <nav><button onClick={()=>show(null)}>← Все игры</button><span>Эпизод {item.episode} · Ход {moment.turn+1}</span>
    <button onClick={()=>start(item)}>Заново</button><button onClick={next}>Далее →</button></nav>
    <Show when={result()} fallback={<Mini game={game} kind={item.id} done={()=>done(g.history().at(-1).text)}/>}>
      <section class="recap"><small>ИТОГ ИСПЫТАНИЯ</small><h1>{item.title}</h1><p>{result()}</p>
        <button class="primary-action" onClick={next}>{item.id==='reserve'?'К первой игре':'Следующая игра'} →</button></section>
    </Show>
  </main>
}
function atlas(){
  return <Show keyed when={open()} fallback={<main class="arcade">
    <header><b>DEUS: CATALYST</b><span>Пройдено {Object.keys(record()).length} / {list.length}</span></header>
    <div class="filters"><h1>Мини-игры</h1>
    <label>Форма с III эпизода<select onChange={e=>pick(forms[e.currentTarget.selectedIndex])}>
      <For each={forms}>{r=><option selected={r===form()}>{msg.forms[r.form]}</option>}</For></select></label>
    <label>Путь с VI эпизода<select onChange={e=>path(ways[e.currentTarget.selectedIndex])}>
      <For each={ways}>{id=><option selected={id===way()}>{msg.culture.ways[id].name}</option>}</For></select></label></div>
    <Show when={warning()}><p role="alert">{warning()}</p></Show>
    <div class="shelf"><For each={list}>{(item,i)=><button onClick={()=>start(item)}>
      <small>ЭПИЗОД {item.episode} <span>{record()[item.id]?'✓':'0'+(i()+1)}</span></small>
      <strong>{item.title}</strong><span>{item.note}</span></button>}</For></div>
    <footer>Отдельные тренировки без изменения сохранений. «Знакомый ритм» использует ваш «Первый зов» до закрытия страницы.</footer>
  </main>}>{entry=>play({entry})}</Show>
}
render(atlas,document.getElementById('root'));
