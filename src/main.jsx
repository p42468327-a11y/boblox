import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import {
  Search, Bell, Heart, Play, Home, Compass, Hammer, ShoppingBag,
  UserRound, MoreHorizontal, ChevronRight, Sparkles, Box, MousePointer2,
  RotateCw, Save, Undo2, Palette, Plus, Settings, TreePine, House,
  Puzzle, Zap, DoorOpen, Bot, Send, Coins, X
} from 'lucide-react';
import './styles.css';

const games = [
  { title: 'Neon Obby', author: 'MegaBlock Studio', likes: '42.8K', players: '12K', scene: 'neon', tag: 'ОББИ' },
  { title: 'Тайная база', author: 'MaksimPlay', likes: '18.5K', players: '8.2K', scene: 'base', tag: 'РОЛЕПЛЕЙ' },
  { title: 'Остров приключений', author: 'SunnyFox', likes: '96.1K', players: '24K', scene: 'island', tag: 'ПРИКЛЮЧЕНИЯ' },
  { title: 'Космический гонщик', author: 'Orbit Lab', likes: '31.4K', players: '6.9K', scene: 'space', tag: 'ГОНКИ' },
];

function Scene({ type, small = false }) {
  return (
    <div className={`scene scene-${type} ${small ? 'small' : ''}`}>
      <div className="scene-sky">
        {type === 'neon' && <><div className="neon-ring ring-a"/><div className="neon-ring ring-b"/><div className="neon-platform p1"/><div className="neon-platform p2"/><div className="neon-platform p3"/></>}
        {type === 'base' && <><div className="mountain m1"/><div className="mountain m2"/><div className="base-building"><b/><i/><em/></div></>}
        {type === 'island' && <><div className="sun"/><div className="cloud c1"/><div className="cloud c2"/><div className="island"><b/><i/><em/></div></>}
        {type === 'space' && <><div className="planet"/><div className="stars"/><div className="ship"><b/><i/></div></>}
      </div>
    </div>
  );
}

function App() {
  const [tab, setTab] = useState('home');
  const [studioMode, setStudioMode] = useState('build');
  const [favorites, setFavorites] = useState(new Set([2]));
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [adminToken, setAdminToken] = useState('');
  const [adminData, setAdminData] = useState(null);
  const [user, setUser] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [avatarTab, setAvatarTab] = useState('body');
  const [creatorName, setCreatorName] = useState('');
  const [creatorPrice, setCreatorPrice] = useState(50);

  useEffect(() => {
    fetch('/api/user/player-12345').then(r => r.json()).then(setUser).catch(() => {});
    fetch('/api/catalog').then(r => r.json()).then(setCatalog).catch(() => {});
  }, []);

  const notify = (text) => {
    setToast(text);
    setTimeout(() => setToast(''), 1800);
  };
  const loginAdmin = async () => {
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: adminCode }),
      });
      if (!response.ok) throw new Error('Неверный код');
      const data = await response.json();
      setAdminToken(data.token);
      const usersResponse = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${data.token}` },
      });
      setAdminData(await usersResponse.json());
      setAdminCode('');
      notify('Админ-панель открыта');
    } catch {
      notify('Неверный код админа');
    }
  };
  const updateUser = async (patch) => {
    if (!adminToken) return;
    const response = await fetch('/api/admin/users/player-12345', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(patch),
    });
    if (response.ok) setAdminData([await response.json()]);
  };
  const claimDaily = async () => {
    const response = await fetch('/api/daily/player-12345', { method: 'POST' });
    const data = await response.json();
    if (response.ok) {
      setUser(prev => ({ ...prev, bobux: data.bobux, lastDailyClaim: data.nextClaim }));
      notify('+10 Bobux получено');
    } else {
      notify('Награда уже получена сегодня');
    }
  };
  const buyItem = async (item) => {
    const response = await fetch(`/api/catalog/${item.id}/purchase`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'player-12345' }),
    });
    const data = await response.json();
    if (response.ok) {
      setUser(data.user);
      notify(`${item.name} куплен`);
    } else {
      notify(response.status === 402 ? 'Недостаточно Bobux' : data.error);
    }
  };
  const equipItem = async (item) => {
    if (!user?.inventory?.includes(item.id)) {
      await buyItem(item);
      return;
    }
    const patch = item.type === 'shirt'
      ? { shirt: item.color }
      : item.type === 'pants'
        ? { pants: item.color }
        : item.type === 'hair'
          ? { hair: item.accessory || 'cap' }
          : { accessory: item.accessory || 'none' };
    const response = await fetch('/api/avatar/player-12345', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (response.ok) {
      setUser(await response.json());
      notify(`${item.name} надет`);
    }
  };
  const createCatalogItem = async () => {
    if (!creatorName.trim()) return notify('Введите название одежды');
    const response = await fetch('/api/catalog/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: creatorName, type: 'shirt', price: creatorPrice, color: user?.equipped?.shirt || '#69aef0', seller: user?.name }),
    });
    if (response.ok) {
      const item = await response.json();
      setCatalog(prev => [...prev, item]);
      setCreatorName('');
      notify('Одежда опубликована в магазине');
    }
  };
  const toggleFavorite = (index) => setFavorites(prev => {
    const next = new Set(prev);
    next.has(index) ? next.delete(index) : next.add(index);
    notify(next.has(index) ? 'Добавлено в избранное' : 'Удалено из избранного');
    return next;
  });

  const filtered = games.filter(g => g.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="logo" onClick={() => setTab('home')} aria-label="BOBLOX">
          <span>BOB</span><b>LOX</b>
        </button>
        <div className="header-actions">
          <button className="icon-button notification" aria-label="Уведомления"><Bell size={20}/><i/></button>
          <button className="balance" onClick={() => notify(`Баланс Bobux: ${(user?.bobux ?? 1240).toLocaleString('ru-RU')}`)}>
            <span className="bobux">B</span><strong>{(user?.bobux ?? 1240).toLocaleString('ru-RU')}</strong><Plus size={16}/>
          </button>
          <button className="avatar" onClick={() => notify('Профиль открывается')}><span>😎</span></button>
        </div>
      </header>

      <main>
        {tab === 'home' && (
          <div className="page home-page">
            <div className="search-row">
              <label className="search">
                <Search size={20}/>
                <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Поиск игр"/>
                {query && <button onClick={() => setQuery('')}><X size={16}/></button>}
              </label>
              <button className="filter-button"><MoreHorizontal size={22}/></button>
            </div>

            <section className="hero">
              <div className="hero-art"><Scene type="island"/></div>
              <div className="hero-content">
                <span className="hero-kicker">СЕГОДНЯ В ТРЕНДЕ</span>
                <h1>Остров приключений</h1>
                <p>Исследуй остров, найди сокровища и стань легендой!</p>
                <div className="hero-meta"><span><UserRound size={14}/> 24K</span><span className="rating">★★★★★</span></div>
                <button className="play-primary" onClick={() => setTab('play')}><Play size={19} fill="currentColor"/> Играть</button>
              </div>
            </section>

            <SectionTitle title="Популярные игры" action="Смотреть все"/>
            <div className="game-grid">
              {filtered.slice(0, 4).map((game, i) => (
                <GameCard key={game.title} game={game} index={i} favorite={favorites.has(i)} onFavorite={() => toggleFavorite(i)} onPlay={() => setTab('play')}/>
              ))}
            </div>

            <SectionTitle title="Рекомендуем для тебя" action="Ещё"/>
            <div className="recommend-row">
              {games.slice().reverse().map((game, i) => (
                <GameCard key={game.title} game={game} index={i + 4} compact favorite={favorites.has(i + 4)} onFavorite={() => toggleFavorite(i + 4)} onPlay={() => setTab('play')}/>
              ))}
            </div>
          </div>
        )}

        {tab === 'discover' && (
          <div className="page catalog-page">
            <h1>Каталог игр</h1>
            <div className="category-pills">
              {['Все', 'Приключения', 'Обби', 'Гонки', 'Ролеплей', 'Хоррор'].map((c, i) => <button className={i === 0 ? 'active' : ''} key={c}>{c}</button>)}
            </div>
            <div className="catalog-grid">
              {[...games, ...games].map((game, i) => (
                <GameCard key={`${game.title}-${i}`} game={game} index={i} favorite={favorites.has(i)} onFavorite={() => toggleFavorite(i)} onPlay={() => setTab('play')}/>
              ))}
            </div>
          </div>
        )}

        {tab === 'create' && (
          <Studio mode={studioMode} setMode={setStudioMode} notify={notify}/>
        )}

        {tab === 'shop' && (
          <div className="page shop-page">
            <div className="shop-heading"><div><h1>Магазин</h1><p>Одежда и аксессуары от игроков</p></div><button onClick={claimDaily}>Ежедневно: +10 <Coins size={13}/></button></div>
            <div className="shop-category">
              {['Все','Одежда','Аксессуары','Создано игроками'].map((label,i)=><button key={label} className={i===0?'active':''}>{label}</button>)}
            </div>
            <div className="shop-grid">
              {catalog.map((item, i) => (
                <div className="shop-card" key={item.id}>
                  <div className={`shop-avatar item-${item.type}`} style={{ '--item-color': item.color || '#69aef0' }}>
                    <span>{item.type === 'hair' ? (item.accessory === 'crown' ? '👑' : '🧢') : item.type === 'accessory' ? '⚔️' : item.type === 'pants' ? '👖' : '👕'}</span>
                  </div>
                  <h3>{item.name}</h3><p>Автор: {item.owner}</p>
                  {user?.inventory?.includes(item.id)
                    ? <button className="owned" onClick={() => equipItem(item)}>Надеть</button>
                    : <button onClick={() => buyItem(item)}><Coins size={14}/> {item.price}</button>}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <div className="page profile-page">
            <div className="profile-card">
              <AvatarPreview equipped={user?.equipped}/>
              <h1>{user?.name || 'Игрок 12345'} {user?.verified && <b className="verified-badge">✓</b>}</h1><p>@boblox_player</p>
              <div className="profile-stats"><div><strong>{user?.inventory?.length || 2}</strong><span>Предметов</span></div><div><strong>342</strong><span>Друзья</span></div><div><strong>1.2K</strong><span>Подписчики</span></div></div>
            </div>
            <SectionTitle title="Кастомизатор аватара" action="Сохранить"/>
            <div className="avatar-customizer">
              <div className="avatar-tabs">
                {[['body','Тело'],['shirt','Одежда'],['hair','Причёска'],['accessory','Аксессуар']].map(([id,label])=>(
                  <button key={id} className={avatarTab===id?'active':''} onClick={()=>setAvatarTab(id)}>{label}</button>
                ))}
              </div>
              {avatarTab === 'body' && <div className="swatch-grid">
                {['#ffc29b','#d99a70','#8d573d','#5a3828','#f4d0b5'].map(color=><button key={color} style={{background:color}} className={user?.equipped?.skin===color?'active':''} onClick={async()=>{
                  const r=await fetch('/api/avatar/player-12345',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({skin:color})});if(r.ok)setUser(await r.json());
                }}/>)}
              </div>}
              {avatarTab === 'shirt' && <div className="swatch-grid">
                {['#69aef0','#69d6a7','#ff7777','#ffd45c','#8f73d9','#30384a'].map(color=><button key={color} style={{background:color}} className={user?.equipped?.shirt===color?'active':''} onClick={async()=>{
                  const r=await fetch('/api/avatar/player-12345',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({shirt:color})});if(r.ok)setUser(await r.json());
                }}/>)}
              </div>}
              {avatarTab === 'hair' && <div className="hair-grid">
                {[['none','Без кепки'],['cap','Кепка'],['crown','Корона']].map(([id,label])=>(
                  <button key={id} className={user?.equipped?.hair===id?'active':''} onClick={async()=>{
                    const r=await fetch('/api/avatar/player-12345',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({hair:id})});if(r.ok)setUser(await r.json());
                  }}>{id==='crown'?'👑':id==='cap'?'🧢':'○'}<span>{label}</span></button>
                ))}
              </div>}
              {avatarTab === 'accessory' && <div className="hair-grid">
                {[['none','Ничего'],['sword','Меч'],['bag','Рюкзак']].map(([id,label])=>(
                  <button key={id} className={user?.equipped?.accessory===id?'active':''} onClick={async()=>{
                    const r=await fetch('/api/avatar/player-12345',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({accessory:id})});if(r.ok)setUser(await r.json());
                  }}>{id==='sword'?'⚔️':id==='bag'?'🎒':'○'}<span>{label}</span></button>
                ))}
              </div>}
            </div>
            <SectionTitle title="Опубликовать одежду" action="Создать"/>
            <div className="create-clothing">
              <input value={creatorName} onChange={e=>setCreatorName(e.target.value)} placeholder="Название предмета"/>
              <label><Coins size={13}/><input type="number" min="1" max="10000" value={creatorPrice} onChange={e=>setCreatorPrice(Number(e.target.value))}/></label>
              <button onClick={createCatalogItem}>Опубликовать</button>
            </div>
            <SectionTitle title="Друзья" action="Добавить"/>
            <div className="friend-row">
              {[
                ['sunnyfox', 'Солнечная Лиса', 'В игре'],
                ['maksimplay', 'Максим', 'Онлайн'],
              ].map(([id, name, status]) => (
                <div className="friend" key={id}><div className="friend-avatar">{id === 'sunnyfox' ? '🦊' : '🧢'}</div><div><strong>{name}</strong><span>{status}</span></div><button onClick={() => notify(`Приглашение отправлено: ${name}`)}>Пригласить</button></div>
              ))}
            </div>
            <SectionTitle title="Мои проекты" action="Создать"/>
            <div className="project-row"><Scene type="neon" small/><div><h3>Мой Neon Obby</h3><p>Изменён сегодня</p></div><button onClick={() => setTab('create')}>Редактировать</button></div>
            <button className="admin-link" onClick={() => setAdminOpen(true)}>Админ-панель</button>
          </div>
        )}

        {tab === 'play' && <PlayWorld onExit={() => setTab('home')} equipped={user?.equipped}/>}
      </main>

      {tab !== 'play' && <nav className="bottom-nav">
        {[
          ['home','Главная',Home], ['discover','Открыть',Compass], ['create','Создать',Hammer],
          ['shop','Магазин',ShoppingBag], ['profile','Профиль',UserRound]
        ].map(([id,label,Icon]) => (
          <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
            <Icon size={22} fill={tab === id ? 'currentColor' : 'none'} strokeWidth={tab === id ? 2.5 : 2}/>
            <span>{label}</span>
          </button>
        ))}
      </nav>}
      {adminOpen && (
        <div className="admin-overlay" onClick={() => setAdminOpen(false)}>
          <div className="admin-modal" onClick={event => event.stopPropagation()}>
            <div className="admin-modal-head"><div><span>BOBLOX</span><h2>Админ-панель</h2></div><button onClick={() => setAdminOpen(false)}><X size={18}/></button></div>
            {!adminToken ? (
              <div className="admin-login">
                <label>Секретный код</label>
                <input type="password" value={adminCode} onChange={e => setAdminCode(e.target.value)} placeholder="••••" maxLength={8}/>
                <button onClick={loginAdmin}>Войти</button>
              </div>
            ) : (
              <div className="admin-controls">
                <button onClick={() => updateUser({ verified: true })}><span>✓</span><div><strong>Галочка</strong><small>Выдать игроку</small></div></button>
                <button onClick={() => updateUser({ flight: true })}><span>↑</span><div><strong>Полёт</strong><small>Включить режим</small></div></button>
                <button onClick={() => updateUser({ infiniteBobux: true })}><span>∞</span><div><strong>Бесконечные Bobux</strong><small>Авторитет сервера</small></div></button>
                <button onClick={() => updateUser({ bobux: 1000000 })}><span>B</span><div><strong>1 000 000 Bobux</strong><small>Начислить разово</small></div></button>
              </div>
            )}
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function SectionTitle({ title, action }) {
  return <div className="section-title"><h2>{title}</h2><button>{action}<ChevronRight size={17}/></button></div>;
}

function GameCard({ game, index, compact = false, favorite, onFavorite, onPlay }) {
  return (
    <article className={`game-card ${compact ? 'compact-card' : ''}`}>
      <div className="card-art">
        <Scene type={game.scene}/>
        <span className="game-tag">{game.tag}</span>
        <button className={`heart ${favorite ? 'liked' : ''}`} onClick={onFavorite} aria-label="Избранное"><Heart size={17} fill={favorite ? 'currentColor' : 'none'}/></button>
        <button className="card-play" onClick={onPlay}><Play size={16} fill="currentColor"/></button>
      </div>
      <div className="card-info">
        <h3>{game.title}</h3>
        <p>{game.author}</p>
        <div className="card-meta"><span><Heart size={13} fill="currentColor"/> {game.likes}</span><span><UserRound size={13}/> {game.players}</span></div>
      </div>
    </article>
  );
}

function Studio({ mode, setMode, notify }) {
  const [prompt, setPrompt] = useState('');
  const [created, setCreated] = useState(false);
  return (
    <div className="studio-page">
      <div className="studio-header">
        <div><button className="studio-back" onClick={() => notify('Проект сохранён')}><Save size={18}/></button><div><span>Проект</span><h1>Мой мир</h1></div></div>
        <button className="publish" onClick={() => notify('Проект опубликован')}>Опубликовать</button>
      </div>
      <div className="mode-tabs">
        <button className={mode === 'build' ? 'active' : ''} onClick={() => setMode('build')}><Box size={18}/> Построить</button>
        <button className={mode === 'script' ? 'active' : ''} onClick={() => setMode('script')}><Puzzle size={18}/> Скрипты</button>
        <button className={mode === 'ai' ? 'active' : ''} onClick={() => setMode('ai')}><Sparkles size={18}/> AI Creator</button>
      </div>
      {mode === 'build' && <BuildMode notify={notify}/>}
      {mode === 'script' && <ScriptMode notify={notify}/>}
      {mode === 'ai' && (
        <div className="ai-mode">
          <div className="ai-visual"><div className="magic-orb"><Sparkles size={48}/></div><span>ИИ создаст мир по вашему описанию</span></div>
          <label>Опишите свою игру</label>
          <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Например: яркий остров с парящими платформами, сокровищами и дружелюбным NPC..."/>
          <button className="generate" disabled={!prompt.trim()} onClick={() => {setCreated(true); notify('ИИ создаёт игру...')}}>{created ? <><Zap size={19}/> Игра создана</> : <><Sparkles size={19}/> Создать игру</>}</button>
        </div>
      )}
    </div>
  );
}

function BuildMode({ notify }) {
  const [tool, setTool] = useState('select');
  const [color, setColor] = useState('#7bdc45');
  return (
    <div className="build-mode">
      <aside className="tools">
        {[[ 'select', MousePointer2], ['block', Box], ['rotate', RotateCw], ['paint', Palette], ['undo', Undo2]].map(([id,Icon]) =>
          <button key={id} className={tool === id ? 'active' : ''} onClick={() => setTool(id)}><Icon size={20}/></button>)}
      </aside>
      <div className="editor-viewport"><World3D mode="build"/></div>
      <aside className="objects-panel">
        <h3>Объекты</h3>
        {[
          [Box,'Блок'], [TreePine,'Дерево'], [House,'Дом'], [Settings,'Декор']
        ].map(([Icon,name]) => <button key={name} onClick={() => notify(`${name} добавлен`)}><Icon size={20}/><span>{name}</span><Plus size={15}/></button>)}
        <h3>Цвет</h3>
        <div className="color-row">{['#7bdc45','#ffcf32','#ff6b68','#6ea8ff','#a96af0'].map(c => <button key={c} className={color === c ? 'active' : ''} style={{background:c}} onClick={() => setColor(c)}/>)}</div>
      </aside>
    </div>
  );
}

function ScriptMode({ notify }) {
  const blocks = [
    [Zap,'Когда игра началась','event'],
    [DoorOpen,'Если нажата дверь','logic'],
    [Bot,'Создать NPC','action'],
  ];
  return (
    <div className="script-mode">
      <aside className="block-library">
        <h3>Блоки</h3>
        {blocks.map(([Icon,label,type]) => <button key={label}><Icon size={18}/><span>{label}</span></button>)}
      </aside>
      <div className="script-canvas">
        <div className="script-line event"><Zap size={18}/><span>Когда игра началась</span></div>
        <div className="script-line logic"><DoorOpen size={18}/><span>Если нажата дверь</span></div>
        <div className="script-line action"><Bot size={18}/><span>Создать NPC</span><button onClick={() => notify('Параметр NPC настроен')}>Настроить</button></div>
        <button className="add-block" onClick={() => notify('Выберите блок слева')}><Plus size={20}/></button>
      </div>
    </div>
  );
}

function AvatarPreview({ equipped }) {
  const colors = equipped || { skin:'#ffc29b', shirt:'#69aef0', pants:'#30384a', hair:'cap', accessory:'none' };
  return (
    <div className="avatar-preview" style={{ '--skin': colors.skin, '--shirt': colors.shirt, '--pants': colors.pants }}>
      <div className="preview-avatar">
        <div className="preview-head"><i/><b/><em/></div>
        {colors.hair === 'crown' ? <div className="preview-crown">♛</div> : colors.hair === 'cap' ? <div className="preview-cap"/> : null}
        <div className="preview-body"/>
        <div className="preview-arm left"/><div className="preview-arm right"/>
        <div className="preview-leg left"/><div className="preview-leg right"/>
        {colors.accessory === 'sword' && <div className="preview-sword"/>}
        {colors.accessory === 'bag' && <div className="preview-bag"/>}
      </div>
    </div>
  );
}

function World3D({ mode = 'play', equipped }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(mode === 'build' ? 0xa9c9df : 0x82c8ef);
    scene.fog = new THREE.Fog(0x82c8ef, 24, 48);

    const camera = new THREE.PerspectiveCamera(48, mount.clientWidth / mount.clientHeight, 0.1, 100);
    camera.position.set(9, 9, 12);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x5a7e55, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(-8, 14, 8);
    sun.castShadow = true;
    scene.add(sun);

    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.45, 24),
      new THREE.MeshStandardMaterial({ color: 0x77b85a })
    );
    ground.position.y = -0.25;
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new THREE.GridHelper(24, 24, 0xc7dfae, 0xc7dfae);
    grid.position.y = 0.01;
    scene.add(grid);

    const addBox = (x, y, z, sx, sy, sz, color) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(sx, sy, sz),
        new THREE.MeshStandardMaterial({ color, roughness: 0.65 })
      );
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    };

    addBox(-6, 0.8, -2, 3, 1.6, 3, 0xffc44d);
    addBox(-6, 2.35, -2, 3.2, 0.5, 3.2, 0xd85f55);
    addBox(3, 0.55, -4, 2.2, 1.1, 2.2, 0x62a8ef);
    addBox(5.8, 1.2, 3.5, 2, 2.4, 2, 0xf2efe4);
    addBox(5.8, 2.7, 3.5, 2.4, 0.35, 2.4, 0xe95d53);

    const makeAvatar = (outfit = equipped || { skin:'#ffc29b', shirt:'#69aef0', pants:'#30384a', hair:'cap', accessory:'none' }) => {
      const group = new THREE.Group();
      const color = typeof outfit === 'number' ? outfit : new THREE.Color(outfit.shirt || '#69aef0');
      const skin = typeof outfit === 'number' ? new THREE.Color('#ffc29b') : new THREE.Color(outfit.skin || '#ffc29b');
      const pants = typeof outfit === 'number' ? new THREE.Color('#30384a') : new THREE.Color(outfit.pants || '#30384a');
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.12, 0.58), new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
      body.position.y = 1.25;
      body.castShadow = true;
      group.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.78), new THREE.MeshStandardMaterial({ color: skin, roughness: 0.55 }));
      head.position.y = 2.22;
      head.castShadow = true;
      group.add(head);
      for (const x of [-0.53, 0.53]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 0.28), new THREE.MeshStandardMaterial({ color: skin }));
        arm.position.set(x, 1.28, 0);
        arm.castShadow = true;
        group.add(arm);
      }
      for (const x of [-0.24, 0.24]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.78, 0.38), new THREE.MeshStandardMaterial({ color: pants }));
        leg.position.set(x, 0.38, 0);
        leg.castShadow = true;
        group.add(leg);
      }
      for (const x of [-0.22, 0.22]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.03), new THREE.MeshStandardMaterial({ color: 0x30384a }));
        eye.position.set(x, 2.26, 0.405);
        group.add(eye);
      }
      const hair = typeof outfit === 'number' ? 'none' : outfit.hair;
      if (hair === 'cap') {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.18, 0.82), new THREE.MeshStandardMaterial({ color: 0xef5b55 }));
        cap.position.set(0, 2.66, 0);
        cap.castShadow = true;
        group.add(cap);
        const brim = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.28), new THREE.MeshStandardMaterial({ color: 0xd44a48 }));
        brim.position.set(0, 2.62, 0.48);
        group.add(brim);
      } else if (hair === 'crown') {
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.22, 8), new THREE.MeshStandardMaterial({ color: 0xffd45c, metalness: 0.45 }));
        crown.position.y = 2.72;
        group.add(crown);
      }
      const accessory = typeof outfit === 'number' ? 'none' : outfit.accessory;
      if (accessory === 'sword') {
        const sword = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.25, 0.09), new THREE.MeshStandardMaterial({ color: 0x67d7ef, emissive: 0x1d7080 }));
        sword.position.set(-0.78, 1.2, 0);
        sword.rotation.z = -0.25;
        group.add(sword);
      } else if (accessory === 'bag') {
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.2), new THREE.MeshStandardMaterial({ color: 0x82644f }));
        bag.position.set(0, 1.1, -0.42);
        group.add(bag);
      }
      scene.add(group);
      return group;
    };

    const localPlayer = makeAvatar();
    localPlayer.position.set(0, 0, 4);
    const remotePlayers = new Map();
    const keys = new Set();
    let socket = null;

    if (mode === 'play') {
      socket = new WebSocket(`${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/ws`);
      socket.onmessage = event => {
        const message = JSON.parse(event.data);
        if (message.type === 'presence-init') {
          message.players.forEach(player => {
            if (player.id) {
              const avatar = makeAvatar(player.id === 'player-12345' ? 0xffc44d : 0x64bd75);
              avatar.position.set(player.x || 0, player.y || 0, player.z || 0);
              remotePlayers.set(player.id, avatar);
            }
          });
        } else if (message.type === 'presence') {
          const avatar = remotePlayers.get(message.id) || makeAvatar(0x64bd75);
          remotePlayers.set(message.id, avatar);
          avatar.position.set(message.data.x, message.data.y, message.data.z);
        } else if (message.type === 'presence-add') {
          if (!remotePlayers.has(message.player.id)) remotePlayers.set(message.player.id, makeAvatar(0x64bd75));
        } else if (message.type === 'presence-remove') {
          const avatar = remotePlayers.get(message.id);
          if (avatar) scene.remove(avatar);
          remotePlayers.delete(message.id);
        }
      };
    }

    const keyDown = event => keys.add(event.key.toLowerCase());
    const keyUp = event => keys.delete(event.key.toLowerCase());
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);

    let frame;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      if (mode === 'play') {
        const speed = 0.09;
        if (keys.has('w') || keys.has('arrowup')) localPlayer.position.z -= speed;
        if (keys.has('s') || keys.has('arrowdown')) localPlayer.position.z += speed;
        if (keys.has('a') || keys.has('arrowleft')) localPlayer.position.x -= speed;
        if (keys.has('d') || keys.has('arrowright')) localPlayer.position.x += speed;
        camera.position.lerp(new THREE.Vector3(localPlayer.position.x + 7, 7, localPlayer.position.z + 9), 0.04);
        camera.lookAt(localPlayer.position);
        if (socket?.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: 'move', data: { x: localPlayer.position.x, y: 0, z: localPlayer.position.z } }));
        }
      }
      renderer.render(scene, camera);
    };
    animate();

    const resize = () => {
      if (!mount.clientWidth || !mount.clientHeight) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('resize', resize);
      socket?.close();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, [mode, equipped]);

  return <div className="world3d" ref={mountRef}/>;
}

function PlayWorld({ onExit, equipped }) {
  return (
    <div className="play-world">
      <World3D mode="play" equipped={equipped}/>
      <div className="play-top">
        <button onClick={onExit}><X size={18}/></button>
        <div><strong>Остров приключений</strong><span>12 игроков онлайн</span></div>
      </div>
      <div className="play-chat"><span>SunnyFox: Привет всем! 👋</span></div>
      <div className="play-controls"><button>↟</button><div><button>↑</button><span><button>←</button><button>→</button></span><button>↓</button></div></div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
