const SCENES = [
  {
    id: 'scene-01', title: '自白與動機', location: '老宅・深夜', coordinate: '41° N / 13° W', mood: '每一夜，都是一次練習。',
    discoveries: [
      { id: 'eye', label: '禿鷹眼', x: 57, y: 34, note: '那隻眼睛像蒙著薄霧。每次它望向我，我的血液就冷了下來。' },
      { id: 'ear', label: '異常敏銳的耳朵', x: 28, y: 56, note: '我聽得見牆裡的蟲，也聽得見地獄深處的聲音。' },
      { id: 'door', label: '房門', x: 82, y: 67, note: '門縫只要再寬一點，整個祕密就會被看見。' }
    ]
  },
  {
    id: 'scene-02', title: '七夜潛行', location: '老人房・午夜', coordinate: '23:59 / NIGHT 01—07', mood: '門軸不能發出一點聲音。',
    discoveries: [
      { id: 'lantern', label: '遮光提燈', x: 38, y: 52, note: '黑色燈罩收住光，只留一道能被控制的細縫。' },
      { id: 'door', label: '門鎖', x: 76, y: 33, labelSide: 'below', note: '我每天都練習轉動它，慢到比鐘錶的分針還慢。' },
      { id: 'bed', label: '熟睡的老人', x: 56, y: 76, labelSide: 'below', note: '七個夜晚，眼睛都沒有睜開。我只能等。' }
    ]
  },
  {
    id: 'scene-03', title: '第八夜', location: '老人房・第八夜', coordinate: '00:01 / THE EIGHTH NIGHT', mood: '「是誰在那裡？」',
    discoveries: [
      { id: 'latch', label: '滑動的門閂', x: 75, y: 35, note: '這一次，門鎖發出一聲輕響。床上的人突然坐起。' },
      { id: 'beam', label: '一縷微光', x: 40, y: 55, note: '我屏住呼吸。時間一分一秒地過去，我沒有動。' },
      { id: 'oldman', label: '床上的身影', x: 57, y: 75, note: '黑暗中，老人仍坐著聆聽。' }
    ]
  },
  {
    id: 'scene-04', title: '凝視與心跳', location: '老人房・凝視', coordinate: 'HEAR / FEEL / WAIT', mood: '那聲音越來越快。',
    discoveries: [
      { id: 'eye', label: '睜開的眼睛', x: 50, y: 35, note: '提燈的一線光落在那隻睜開的、淡藍色的眼睛上。' },
      { id: 'heartbeat', label: '心跳', x: 65, y: 71, note: '像裹在棉花裡的鐘錶聲。越來越急，越來越響。' }
    ]
  },
  {
    id: 'scene-05', title: '行凶', location: '老人房・寂靜破裂', coordinate: 'THE DEED', mood: '整棟房子都聽見了。',
    discoveries: [
      { id: 'bed', label: '翻覆的床', x: 54, y: 68, note: '一聲尖叫之後，厚重的床壓住了房間裡的聲音。' },
      { id: 'lantern', label: '打開的燈罩', x: 50, y: 39, note: '我以為一切都已經結束。但心跳還沒有停。' }
    ]
  },
  {
    id: 'scene-06', title: '藏屍', location: '老宅・地板下', coordinate: '03:17 / NO WITNESSES', mood: '木板合上，房間恢復整潔。',
    discoveries: [
      { id: 'floor', label: '地板縫隙', x: 38, y: 74, note: '地板重新蓋好，沒有血跡，也沒有任何痕跡。' },
      { id: 'rug', label: '地毯', x: 71, y: 69, note: '我把椅子放在地毯上方，等著天亮。' }
    ]
  },
  {
    id: 'scene-07', title: '警方來訪', location: '老宅・清晨', coordinate: 'KNOCK / KNOCK / KNOCK', mood: '「我聽見一聲尖叫。」',
    discoveries: [
      { id: 'door', label: '門口的警員', x: 76, y: 42, note: '鄰居聽見尖叫，警員來查問。我平靜地請他們進來。' },
      { id: 'chair', label: '椅子', x: 29, y: 70, note: '我把椅子搬到地板上，坐在那具屍體的正上方。' },
      { id: 'floor', label: '地板', x: 64, y: 86, note: '他們說笑、聊天。可我聽見的不是他們的聲音。' }
    ]
  },
  {
    id: 'scene-08', title: '崩潰招供', location: '老宅・心跳聲', coordinate: 'LOUDER / LOUDER / LOUDER', mood: '「把地板掀開——就在這裡！」',
    discoveries: [
      { id: 'heart', label: '地板下的聲音', x: 49, y: 70, note: '那聲音穿過木頭，穿過耳朵，也穿過所有人的沉默。' },
      { id: 'officer', label: '警員的平靜', x: 78, y: 48, note: '他們沒有聽見嗎？還是他們在嘲笑我？' },
      { id: 'confession', label: '招供', x: 27, y: 43, note: '再也承受不住。我把地板指給他們看。' }
    ]
  }
];

const $ = (selector) => document.querySelector(selector);
const audio = $('#narration');
const state = {
  cues: [], scenes: [], sceneIndex: 0, visited: new Set(), currentCue: null,
  started: false, playback: 'ready', language: 'en', captions: true, muted: false,
  toastTimer: 0, toastMeta: null, scrubbing: false, heartbeatStoppedForScene: false
};

let heartbeatContext = null;
let heartbeatMaster = null;
let heartbeatTimer = 0;
let heartAccentTimer = 0;
let nextHeartbeatAt = 0;

const ui = {
  chapterKicker: $('#chapter-kicker'), chapterCurrent: $('#chapter-current'), chapterTotal: $('#chapter-total'),
  sceneLocation: $('#scene-location'), sceneCoordinate: $('#scene-coordinate'), sceneArt: $('#scene-art'),
  artCaption: $('#art-caption'), artIndex: $('#art-index-number'), hotspots: $('#hotspots'),
  scenePrompt: $('#scene-prompt'), sceneStatus: $('.scene-status'), discoveryCount: $('#discovery-count'),
  captionZh: $('#caption-zh'), captionEn: $('#caption-en'), captionCopy: $('#caption-copy'),
  cueNote: $('#cue-note'), narrationState: $('#narration-state'), audioBars: $('#audio-bars'),
  progress: $('#progress-slider'), timeCurrent: $('#time-current'), timeEnd: $('#time-end'),
  playButton: $('#play-button'), playLabel: $('#play-label'), continueButton: $('#continue-button'),
  previousButton: $('#previous-scene'), startButton: $('#start-button'), intro: $('#intro-overlay'),
  soundToggle: $('#sound-toggle'), toast: $('#toast')
};

const EN_SCENES = [
  ['Confession and Motive','The Old House · Late Night','Every night is a rehearsal.',['Vulture eye','Unnaturally keen ear','Bedroom door']],
  ['Seven Nights','The Old Man’s Room · Midnight','The hinge must not make a sound.',['Shuttered lantern','Door lock','Sleeping old man']],
  ['The Eighth Night','The Old Man’s Room · Night Eight','“Who’s there?”',['Sliding latch','A sliver of light','Figure in bed']],
  ['The Gaze and the Heartbeat','The Old Man’s Room · The Gaze','The sound grew faster.',['Opened eye','Heartbeat']],
  ['The Deed','The Old Man’s Room · Silence Shattered','The whole house heard it.',['Overturned bed','Opened lantern']],
  ['The Hiding','The Old House · Beneath the Floor','The boards closed; the room was tidy again.',['Floorboard gap','Rug']],
  ['The Police Arrive','The Old House · Morning','“I heard a shriek.”',['Police at the door','Chair','Floorboards']],
  ['The Confession','The Old House · The Heartbeat','“Tear up the planks—right here!”',['Sound beneath the floor','Calm officers','Confession']]
];
const EN_NOTES = [
  ['That eye seemed veiled in mist. Whenever it looked at me, my blood ran cold.','I heard insects in the walls, and voices from the depths of hell.','A little more space beneath the door, and the whole secret would be seen.'],
  ['The black shade held back the light, leaving only a narrow, controlled slit.','I practiced turning it each day, slower than the minute hand of a clock.','For seven nights his eyes never opened. I could only wait.'],
  ['This time the latch gave a faint click. The man in bed suddenly sat up.','I held my breath. Minutes passed, and I did not move.','In the darkness, the old man sat listening.'],
  ['A line of lantern light fell on that open, pale blue eye.','Like a watch wrapped in cotton. Faster and louder with every moment.'],
  ['After a scream, the heavy bed pressed the room’s sound into silence.','I thought it was over. But the heartbeat had not stopped.'],
  ['The boards were back in place: no blood, no trace of anything.','I placed the chair over the rug and waited for dawn.'],
  ['A neighbor heard a shriek. The officers came to ask questions; I calmly invited them in.','I moved the chair over the floor and sat directly above the body.','They laughed and chatted. But what I heard was not their voices.'],
  ['The sound passed through the boards, through my ears, through everyone’s silence.','Could they not hear it? Or were they mocking me?','I could bear it no longer. I pointed them to the floor.']
];
const UI_COPY = {
  en: { interactive:'INTERACTIVE STORY', chapter:'CHAPTER', scene:'Story scene', investigate:'Investigable scene objects', prompt:'Tap a glimmer in the scene to investigate.', ready:'All clues found. Ready to continue?', waiting:'The narration paused. {n} {clue} {verb}.', quiet:'At last, the house is quiet.', locked:'All clues found. Please listen to the rest of this chapter to continue.', gathered:'All clues found. Keep listening; you can continue when this chapter ends.', remaining:'{n} {clue} {verb} in the scene.', narration:'Narration and playback controls', idle:'Narration ready', playing:'Now playing', explore:'Explore this scene', ended:'Story complete', paused:'Narration paused', resume:'Resume narration', start:'Start story', pause:'Pause narration', replay:'Replay this chapter', continue:'Finish exploring and continue', finish:'Finish story', done:'Story completed', audioError:'Audio could not be loaded. Check assets/audio/narration.mp3.', cueEstimate:'Caption timing is estimated and still needs review', cueReviewed:'Caption timing reviewed', soundOn:'Unmute narration', soundOff:'Mute narration', introTitle:'Some sounds, once heard,<br><span>cannot be unheard.</span>', introBody:'Enter a sleeping old house. Hear his defense and investigate the traces that should never have been seen.', introFoot:'Sound recommended · Contains psychological horror and descriptions of murder', enter:'Enter the story', thanks:'Thank you for playing', ending:'The house is quiet now. The heartbeat remains.', sources:'SOURCES', original:'The Tell-Tale Heart by Edgar Allan Poe', translation:'Chinese text · The News Lens 關鍵評論', performance:'Audio performance · Gates of Imagination', restart:'Play again' },
  zh: { interactive:'互動短篇', chapter:'第', scene:'故事場景', investigate:'可調查的場景物件', prompt:'點擊場景中的微光，開始調查。', ready:'線索已全部看過。準備好繼續了嗎？', waiting:'旁白在幕尾停下了。還有 {n} 個線索等你發現。', quiet:'這棟房子終於安靜了。', locked:'已集齊線索，請聆聽完本幕旁白以繼續。', gathered:'線索已集齊；繼續聆聽旁白，到幕尾即可繼續。', remaining:'還有 {n} 個線索，藏在畫面裡。', narration:'旁白字幕與播放控制', idle:'旁白待命', playing:'正在播放', explore:'探索本幕', ended:'故事結束', paused:'旁白已暫停', resume:'繼續旁白', start:'開始故事', pause:'暫停旁白', replay:'重播本幕開頭', continue:'完成探索並繼續故事', finish:'完成故事', done:'故事已完成', audioError:'音訊檔載入失敗，請確認 assets/audio/narration.mp3。', cueEstimate:'字幕時間為初步估算，仍待逐段聽校', cueReviewed:'字幕時間已校對', soundOn:'開啟旁白聲音', soundOff:'靜音旁白', introTitle:'有些聲音，<br>一旦聽見就<span>停不下來。</span>', introBody:'走進一棟沉睡的老宅。聽他的辯白，調查那些不該被看見的痕跡。', introFoot:'建議開啟聲音 · 故事含心理恐怖與謀殺描述', enter:'進入故事', thanks:'謝謝遊玩', ending:'老宅終於安靜了，心跳聲卻仍在迴盪。', sources:'資料來源', original:'The Tell-Tale Heart by Edgar Allan Poe', translation:'中文文本 · 關鍵評論網', performance:'演繹音檔 · Gates of Imagination', restart:'重新遊玩' }
};
const t = (key) => UI_COPY[state.language][key];
const clueCountText = (key, count) => t(key)
  .replace('{n}', count)
  .replace('{clue}', count === 1 ? 'clue' : 'clues')
  .replace('{verb}', count === 1 ? 'remains' : 'remain');
const localizedTarget = (target, index) => state.language === 'en' ? EN_SCENES[state.sceneIndex][3][index] : target.label;

function buildScenes(cues) {
  return SCENES.map((scene) => {
    const sceneCues = cues.filter((cue) => cue.sceneId === scene.id).sort((a, b) => a.order - b.order);
    return {
      ...scene,
      startMs: sceneCues[0]?.startMs ?? 0,
      endMs: sceneCues.at(-1)?.endMs ?? 0,
      cues: sceneCues
    };
  });
}

function formatTime(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(totalSeconds / 60)).padStart(2, '0')}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function roomArt(sceneIndex) {
  const title = escapeHtml(SCENES[sceneIndex].title);
  const windowLight = sceneIndex < 3 ? '#748595' : sceneIndex < 6 ? '#626d7b' : '#8491a0';
  const lamp = [1, 2, 3, 4].includes(sceneIndex) ? `
    <path d="M137 248 196 160 249 252Z" fill="#d2aa62" opacity=".09"/>
    <path d="M181 163h29l-4 16h-21z" fill="#a98956" stroke="#d4b575" stroke-width="1"/>
    <path d="M189 162q7-20 14 0" fill="none" stroke="#e2c78d" stroke-width="2" opacity=".9"/>
    <ellipse cx="196" cy="182" rx="19" ry="5" fill="#e2c78d" opacity=".18"/>` : '';
  const focal = {
    0: `<ellipse cx="244" cy="222" rx="31" ry="19" fill="#0c0b0a" stroke="#826f52" stroke-width="2"/><ellipse cx="246" cy="222" rx="8" ry="13" fill="#8d9b91"/><circle cx="248" cy="222" r="4" fill="#161310"/><path d="M214 222q30-35 61 0-30 33-61 0Z" fill="none" stroke="#c4a36d" stroke-width="1" opacity=".45"/>`,
    1: `<path d="M275 189h55v128h-55z" fill="#110f0d" stroke="#78664d" stroke-width="3"/><path d="M295 216h20v42h-20z" fill="#d1a35c" opacity=".12"/><path d="M286 188v-11h34v11" fill="none" stroke="#a18b67" stroke-width="2"/>`,
    2: `<path d="M136 343q3-70 47-70t47 70" fill="#13110f" stroke="#8d7653" stroke-width="2"/><circle cx="183" cy="284" r="14" fill="#8a765b"/><path d="M169 279q14-21 29 0" fill="#181512"/><path d="M182 311v27" stroke="#b39a72" opacity=".35"/>`,
    3: `<ellipse cx="195" cy="220" rx="68" ry="36" fill="#14110e" stroke="#a98a5b" stroke-width="2"/><ellipse cx="195" cy="220" rx="39" ry="27" fill="#65746d"/><circle cx="197" cy="220" r="14" fill="#171512"/><circle cx="200" cy="218" r="4" fill="#e6d6b1"/><path d="M124 220q70-70 143 0-72 75-143 0Z" fill="none" stroke="#d0b47f" stroke-width="1" opacity=".45"/><path d="M130 195 114 184m36 27-24 7m119-24 18-14m-31 35 28 8" stroke="#a98a5b" opacity=".5"/>`,
    4: `<path d="M106 322 280 271l33 59-177 57Z" fill="#211f21" stroke="#8a7078" stroke-width="2"/><path d="m119 313-20-38m67 21-8-43m93 19 15-42m39 69 28-27" stroke="#9b8185" stroke-width="7"/><path d="m128 339 139-42" stroke="#b38e98" stroke-width="2" opacity=".64"/><path d="M179 326q22-21 42-4" fill="none" stroke="#73656b" stroke-width="2"/>`,
    5: `<path d="M178 353 316 322l42 58-146 44Z" fill="#242831" stroke="#77899a" stroke-width="2"/><path d="m192 367 139-31m-124 51 138-31" stroke="#a1adba" stroke-opacity=".35"/><path d="M45 376h137v13H45z" fill="#20232a" stroke="#72808c" stroke-width="2"/><path d="M65 360 172 344l9 26-105 17Z" fill="#30343b" stroke="#9aa8b3" stroke-width="2"/><path d="M76 390 170 375" stroke="#be727d" stroke-width="2" opacity=".6"/>`,
    6: `<path d="M282 169h58v183h-58z" fill="#101318" stroke="#7e8b9a" stroke-width="2"/><path d="M290 177h42v166h-42z" fill="#38414c" opacity=".44"/><circle cx="324" cy="260" r="3" fill="#c7727d"/><circle cx="306" cy="208" r="12" fill="#111419"/><path d="M294 247q12-23 24 0v55h-24z" fill="#13171d" stroke="#758394" stroke-opacity=".55"/><circle cx="312" cy="204" r="11" fill="#1b2028"/><path d="M303 215v39m21-39v39" stroke="#9aa7b5" opacity=".42"/><path d="M95 350v-60q30-18 60 0v60m-68 0h78v14H87z" fill="#20242c" stroke="#98a3b0" stroke-width="3"/><path d="m97 364-7 58m69-58 8 58" stroke="#8997a4" stroke-width="4"/><path d="M101 298q25-25 49 0" fill="none" stroke="#a84958" stroke-width="2" opacity=".76"/>`,
    7: `<path d="M59 339h272v24H59z" fill="#1b1e25" stroke="#8795a4" stroke-width="2"/><path d="M74 363v25m238-25v25" stroke="#8795a4" stroke-width="4"/><path d="M110 350q42-69 82 0m24 0q42-69 82 0" fill="none" stroke="#a65b69" stroke-width="2" opacity=".65"/><path d="M117 341q32-19 64 0m52 0q32-19 64 0" fill="none" stroke="#bcc5d0" stroke-width="2"/><circle cx="312" cy="225" r="13" fill="#13171d" stroke="#8593a2" stroke-width="2"/><path d="M296 248q16-22 32 0v79h-32z" fill="#161a20" stroke="#8795a4" stroke-width="2"/><path d="M297 264h30m-28 11h26" stroke="#a74c5a" stroke-width="2" opacity=".8"/><circle cx="348" cy="247" r="10" fill="#151920" stroke="#8190a0" stroke-width="2"/><path d="M335 268q13-17 26 0v57h-26z" fill="#171b22" stroke="#7d8b9b" stroke-width="2"/>`
  }[sceneIndex];

  return `<title>${title}</title>
    <defs>
      <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#353c46"/><stop offset=".48" stop-color="#232832"/><stop offset="1" stop-color="#14171d"/></linearGradient>
      <linearGradient id="window" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${windowLight}"/><stop offset="1" stop-color="#191715"/></linearGradient>
      <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#333a43"/><stop offset="1" stop-color="#12151a"/></linearGradient>
      <radialGradient id="moon"><stop stop-color="#e5cd98" stop-opacity=".85"/><stop offset="1" stop-color="#b9985b" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="390" height="510" fill="url(#wall)"/>
    <path d="M0 48H390M0 59H390M0 256H390M0 266H390" stroke="#aeb8c6" stroke-opacity=".12"/>
    <path d="M25 0v260m8-260v260M356 0v260m8-260v260" stroke="#161310" stroke-opacity=".3"/>
    <path d="M52 85q0-50 49-50t49 50v135H52Z" fill="#181613" stroke="#9a8059" stroke-width="4"/>
    <path d="M61 88q0-40 40-40t40 40v120H61Z" fill="url(#window)"/>
    <circle cx="101" cy="100" r="42" fill="url(#moon)" opacity=".58"/>
    <path d="M101 49v157M63 124h76" stroke="#6c5941" stroke-width="4"/>
    <path d="M48 83q15-15 20 0v131q-12 19-20 0Zm107 0q-14-15-20 0v131q12 19 20 0Z" fill="#211a14" stroke="#7b6649" stroke-width="2"/>
    <path d="M0 285 390 274v236H0Z" fill="url(#floor)"/>
    <path d="M0 330 390 314M0 382 390 355M0 443 390 403M48 295l-16 215m92-218-7 218m105-220 5 220m91-224 19 224" stroke="#adb9c8" stroke-opacity=".16" stroke-width="2"/>
    <path d="M277 60h78v215h-78z" fill="#181512" stroke="#8b7552" stroke-width="4"/>
    <path d="M287 70h58v192h-58z" fill="#282118" stroke="#4d3c29" stroke-width="2"/>
    <path d="M292 74v184m48-184v184" stroke="#a58b62" stroke-opacity=".22"/>
    <circle cx="336" cy="171" r="3" fill="#c9a86d"/>
    <path d="M78 381V292q118-30 237 0v89" fill="#181411" stroke="#87704d" stroke-width="4"/>
    <path d="M89 308q105-31 215 0v83H89Z" fill="#33271d" stroke="#5b4933" stroke-width="2"/>
    <path d="M91 311q39-23 76-4v82H91Zm135-4q42-17 77 4v82h-77Z" fill="#403124" opacity=".75"/>
    <path d="M79 285v135m234-135v135" stroke="#866d49" stroke-width="5"/>
    <ellipse cx="195" cy="443" rx="138" ry="27" fill="#080807" opacity=".35"/>
    <path d="M37 454 193 426l160 29" fill="none" stroke="#c4a06a" stroke-opacity=".18"/>
    ${lamp}${focal}
    <text x="24" y="488" fill="#ddc99f" fill-opacity=".38" font-family="monospace" font-size="8" letter-spacing="2">${String(sceneIndex + 1).padStart(2, '0')} / ${String(SCENES.length).padStart(2, '0')}</text>`;
}

function renderScene() {
  const scene = state.scenes[state.sceneIndex];
  if (!scene) return;
  const number = String(state.sceneIndex + 1).padStart(2, '0');
  const english = state.language === 'en';
  ui.chapterKicker.textContent = english ? `${t('chapter')} ${number}  /  ${EN_SCENES[state.sceneIndex][0]}` : `第 ${number} 幕  /  ${scene.title}`;
  ui.chapterCurrent.textContent = number;
  ui.chapterTotal.textContent = String(state.scenes.length).padStart(2, '0');
  ui.sceneLocation.textContent = english ? EN_SCENES[state.sceneIndex][1] : scene.location;
  ui.sceneCoordinate.textContent = scene.coordinate;
  ui.artCaption.textContent = english ? EN_SCENES[state.sceneIndex][2] : scene.mood;
  ui.artIndex.textContent = number;
  ui.sceneArt.innerHTML = roomArt(state.sceneIndex);
  ui.sceneArt.setAttribute('aria-label', english ? `Chapter ${number}: ${EN_SCENES[state.sceneIndex][0]}. Interior of ${EN_SCENES[state.sceneIndex][1]}.` : `第${number}幕：${scene.title}。${scene.location}的老宅內景。`);
  ui.hotspots.replaceChildren();

  scene.discoveries.forEach((target, targetIndex) => {
    const label = localizedTarget(target, targetIndex);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `hotspot${state.visited.has(target.id) ? ' seen' : ''}`;
    button.style.left = `${target.x}%`;
    button.style.top = `${target.y}%`;
    button.setAttribute('aria-label', english ? `Investigate: ${label}` : `調查：${label}`);
    button.setAttribute('aria-pressed', String(state.visited.has(target.id)));
    if (target.labelSide === 'below' || target.y < 25) button.dataset.labelSide = 'below';
    button.innerHTML = `<span class="hotspot-core" aria-hidden="true"></span><span class="hotspot-label">${escapeHtml(label)}</span>`;
    button.addEventListener('click', () => inspectTarget(target, targetIndex));
    ui.hotspots.append(button);
  });
  updateDiscoveryUI();
  updateProgressUI();
}

function updateDiscoveryUI() {
  const scene = state.scenes[state.sceneIndex];
  const count = state.visited.size;
  const total = scene.discoveries.length;
  ui.discoveryCount.textContent = `${count} / ${total}`;
  const allVisited = count >= total;
  ui.sceneStatus.classList.toggle('is-ready', allVisited);

  if (state.playback === 'intermission') {
    ui.scenePrompt.textContent = allVisited ? t('ready') : clueCountText('waiting', total - count);
  } else if (state.playback === 'ended') {
    ui.scenePrompt.textContent = t('quiet');
  } else if (allVisited) {
    ui.scenePrompt.textContent = state.playback === 'playing'
      ? t('locked')
      : t('gathered');
  } else if (count > 0) {
    ui.scenePrompt.textContent = state.language === 'en'
      ? clueCountText('remaining', total - count)
      : t('remaining').replace('{n}', total - count);
  } else {
    ui.scenePrompt.textContent = t('prompt');
  }

  ui.continueButton.disabled = state.playback !== 'intermission' || !allVisited;
  ui.continueButton.setAttribute('aria-label', state.sceneIndex === state.scenes.length - 1 ? t('finish') : t('continue'));
  ui.continueButton.title = state.sceneIndex === state.scenes.length - 1 ? t('finish') : t('continue');
  ui.previousButton.disabled = !state.started;
}

function inspectTarget(target, targetIndex) {
  const note = state.language === 'en' ? EN_NOTES[state.sceneIndex][targetIndex] : target.note;
  if (state.visited.has(target.id)) {
    showToast(note, { sceneIndex: state.sceneIndex, targetIndex });
    return;
  }
  state.visited.add(target.id);
  if ((target.id === 'heartbeat' || target.id === 'heart') && !state.heartbeatStoppedForScene) {
    playHeartbeatAccent();
  }
  if (target.id === 'confession') {
    state.heartbeatStoppedForScene = true;
    stopHeartbeat();
  }
  const label = localizedTarget(target, targetIndex);
  const button = [...ui.hotspots.children].find((element) => element.getAttribute('aria-label') === (state.language === 'en' ? `Investigate: ${label}` : `調查：${label}`));
  if (button) {
    button.classList.add('seen');
    button.setAttribute('aria-pressed', 'true');
  }
  updateDiscoveryUI();
  showToast(note, { sceneIndex: state.sceneIndex, targetIndex });
}

function showToast(message, meta = null) {
  state.toastMeta = meta;
  ui.toast.textContent = message;
  ui.toast.classList.add('is-visible');
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    ui.toast.classList.remove('is-visible');
    state.toastMeta = null;
  }, 3000);
}

function updateCaption() {
  const nowMs = audio.currentTime * 1000;
  const cue = state.scenes[state.sceneIndex]?.cues.find((item) => nowMs >= item.startMs && nowMs < item.endMs) ?? null;
  state.currentCue = cue;
  if (cue) {
    ui.captionZh.textContent = cue.textZhTW;
    ui.captionEn.textContent = cue.textEn;
    ui.cueNote.textContent = cue.reviewStatus === 'needs-listening' ? t('cueEstimate') : t('cueReviewed');
  }
}

function updateProgressUI() {
  const scene = state.scenes[state.sceneIndex];
  if (!scene) return;
  const start = scene.startMs;
  const end = scene.endMs;
  const now = Math.min(Math.max(audio.currentTime * 1000, start), end);
  const pct = end > start ? ((now - start) / (end - start)) * 100 : 0;
  ui.progress.min = String(start / 1000);
  ui.progress.max = String(end / 1000);
  ui.progress.value = String(now / 1000);
  ui.progress.style.setProperty('--progress', `${pct}%`);
  ui.timeCurrent.textContent = formatTime(now);
  ui.timeEnd.textContent = formatTime(end);
}

function updatePlaybackUI() {
  const playing = state.playback === 'playing';
  ui.playButton.classList.toggle('is-playing', playing);
  ui.audioBars.classList.toggle('is-playing', playing);
  ui.playButton.setAttribute('aria-label', playing ? t('pause') : t('start'));
  ui.playLabel.textContent = playing ? t('pause') : state.playback === 'intermission' ? t('explore') : state.playback === 'ended' ? t('ended') : state.started ? t('resume') : t('start');
  ui.narrationState.textContent = playing ? t('playing') : state.playback === 'intermission' ? (state.language === 'en' ? 'Investigate scene' : '調查場景') : state.playback === 'ended' ? t('ended') : state.started ? t('paused') : t('idle');
  ui.playButton.disabled = state.playback === 'intermission' || state.playback === 'ended';
  updateDiscoveryUI();
  updateHeartbeat();
}

// Tune chapter pacing here: chapter 04 = 48→104 BPM, chapter 08 = 64→142 BPM.
// Strength controls synthesized thumps; shake is pixel amplitude; glow controls the red frame halo.
function heartbeatParameters() {
  const scene = state.scenes[state.sceneIndex];
  if (!scene || state.heartbeatStoppedForScene || !['scene-04', 'scene-08'].includes(scene.id)) return null;
  const duration = Math.max(1, scene.endMs - scene.startMs);
  const progress = Math.min(1, Math.max(0, (audio.currentTime * 1000 - scene.startMs) / duration));
  const isFinale = scene.id === 'scene-08';
  return {
    bpm: (isFinale ? 64 : 48) + progress * (isFinale ? 78 : 56),
    strength: (isFinale ? 0.32 : 0.25) + progress * (isFinale ? 0.52 : 0.38),
    shake: (isFinale ? 0.4 : 0.25) + progress * (isFinale ? 1.35 : 0.85),
    glow: 0.08 + progress * (isFinale ? 0.28 : 0.19)
  };
}

async function prepareHeartbeatAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  try {
    if (!heartbeatContext) {
      heartbeatContext = new AudioContextClass();
      heartbeatMaster = heartbeatContext.createGain();
      heartbeatMaster.gain.value = state.muted ? 0 : 0.46;
      heartbeatMaster.connect(heartbeatContext.destination);
    }
    if (heartbeatContext.state === 'suspended') await heartbeatContext.resume();
    return heartbeatContext;
  } catch (error) {
    console.warn('Web Audio heartbeat unavailable.', error);
    return null;
  }
}

function scheduleThud(when, volume, isDub = false) {
  if (!heartbeatContext || !heartbeatMaster || state.muted) return;
  const context = heartbeatContext;
  const oscillator = context.createOscillator();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  const startFrequency = isDub ? 47 : 61;
  const length = isDub ? 0.2 : 0.17;
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(startFrequency, when);
  oscillator.frequency.exponentialRampToValueAtTime(startFrequency * 0.62, when + length);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(isDub ? 142 : 176, when);
  const peak = Math.max(0.0001, Math.min(0.8, volume * (isDub ? 0.54 : 0.72)));
  envelope.gain.setValueAtTime(0.0001, when);
  envelope.gain.linearRampToValueAtTime(peak, when + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, when + length);
  oscillator.connect(filter);
  filter.connect(envelope);
  envelope.connect(heartbeatMaster);
  const noiseLength = Math.floor(context.sampleRate * 0.085);
  const noiseBuffer = context.createBuffer(1, noiseLength, context.sampleRate);
  const noiseData = noiseBuffer.getChannelData(0);
  for (let i = 0; i < noiseData.length; i += 1) noiseData[i] = (Math.random() * 2 - 1) * (1 - i / noiseData.length);
  const noise = context.createBufferSource();
  const noiseFilter = context.createBiquadFilter();
  const noiseEnvelope = context.createGain();
  noise.buffer = noiseBuffer;
  noiseFilter.type = 'lowpass';
  noiseFilter.frequency.setValueAtTime(230, when);
  noiseEnvelope.gain.setValueAtTime(0.0001, when);
  noiseEnvelope.gain.linearRampToValueAtTime(peak * 0.24, when + 0.008);
  noiseEnvelope.gain.exponentialRampToValueAtTime(0.0001, when + 0.085);
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseEnvelope);
  noiseEnvelope.connect(heartbeatMaster);
  oscillator.start(when);
  oscillator.stop(when + length + 0.015);
  noise.start(when);
  noise.stop(when + 0.09);
}

function scheduleHeartbeatPair(when, params) {
  const cycle = 60 / params.bpm;
  scheduleThud(when, params.strength, false);
  scheduleThud(when + Math.max(0.16, cycle * 0.29), params.strength, true);
}

function updateHeartbeatVisuals(params) {
  const shell = $('#game-shell');
  shell.style.setProperty('--heartbeat-period', `${60 / params.bpm}s`);
  shell.style.setProperty('--shake-left', `${-params.shake}px`);
  shell.style.setProperty('--shake-right', `${params.shake}px`);
  shell.style.setProperty('--shake-left-soft', `${-params.shake * 0.72}px`);
  shell.style.setProperty('--shake-right-soft', `${params.shake * 0.58}px`);
  shell.style.setProperty('--shake-left-tiny', `${-params.shake * 0.32}px`);
  shell.style.setProperty('--shake-right-tiny', `${params.shake * 0.18}px`);
  shell.style.setProperty('--heartbeat-glow', String(params.glow));
  shell.classList.add('heartbeat-shake');
}

function heartbeatTick() {
  const params = heartbeatParameters();
  if (!params || state.playback !== 'playing') {
    stopHeartbeat();
    return;
  }
  updateHeartbeatVisuals(params);
  if (!heartbeatContext || heartbeatContext.state !== 'running') return;
  const now = heartbeatContext.currentTime;
  if (nextHeartbeatAt < now - 0.25) nextHeartbeatAt = now + 0.05;
  if (nextHeartbeatAt <= now + 0.12) {
    const scheduledAt = Math.max(nextHeartbeatAt, now + 0.035);
    scheduleHeartbeatPair(scheduledAt, params);
    nextHeartbeatAt = scheduledAt + 60 / params.bpm;
  }
}

function updateHeartbeat() {
  const params = heartbeatParameters();
  if (!params || state.playback !== 'playing') {
    stopHeartbeat();
    return;
  }
  updateHeartbeatVisuals(params);
  if (heartbeatTimer) return;
  nextHeartbeatAt = 0;
  heartbeatTimer = window.setInterval(heartbeatTick, 35);
  void prepareHeartbeatAudio().then(() => { if (heartbeatContext) nextHeartbeatAt = heartbeatContext.currentTime + 0.08; });
}

function stopHeartbeat() {
  if (heartbeatTimer) window.clearInterval(heartbeatTimer);
  heartbeatTimer = 0;
  const shell = $('#game-shell');
  shell.classList.remove('heartbeat-shake', 'heart-accent');
  window.clearTimeout(heartAccentTimer);
  shell.style.removeProperty('--heartbeat-period');
  shell.style.removeProperty('--shake-left');
  shell.style.removeProperty('--shake-right');
  shell.style.removeProperty('--shake-left-soft');
  shell.style.removeProperty('--shake-right-soft');
  shell.style.removeProperty('--shake-left-tiny');
  shell.style.removeProperty('--shake-right-tiny');
  shell.style.removeProperty('--heartbeat-glow');
}

async function playHeartbeatAccent() {
  const params = heartbeatParameters();
  if (!params || state.muted) return;
  await prepareHeartbeatAudio();
  if (heartbeatContext && heartbeatContext.state === 'running') {
    scheduleHeartbeatPair(heartbeatContext.currentTime + 0.035, { ...params, strength: Math.min(0.9, params.strength + 0.13) });
  }
  const shell = $('#game-shell');
  if (!shell.classList.contains('heartbeat-shake')) {
    shell.classList.remove('heart-accent');
    void shell.offsetWidth;
    shell.classList.add('heart-accent');
    window.clearTimeout(heartAccentTimer);
    heartAccentTimer = window.setTimeout(() => shell.classList.remove('heart-accent'), 650);
  }
}

function sceneIndexAt(timeMs) {
  const exact = state.scenes.findIndex((scene) => timeMs >= scene.startMs && timeMs < scene.endMs);
  if (exact >= 0) return exact;
  if (timeMs >= state.scenes.at(-1).endMs) return state.scenes.length - 1;
  return 0;
}

function onTimeUpdate() {
  if (!state.scenes.length) return;
  if (state.playback === 'playing') {
    const scene = state.scenes[state.sceneIndex];
    if (audio.currentTime * 1000 >= scene.endMs - 60) {
      audio.pause();
      audio.currentTime = scene.endMs / 1000;
      state.playback = state.sceneIndex === state.scenes.length - 1 ? 'intermission' : 'intermission';
      updateCaption();
      updatePlaybackUI();
      updateProgressUI();
      return;
    }
    const index = sceneIndexAt(audio.currentTime * 1000);
    if (index !== state.sceneIndex) {
      state.sceneIndex = index;
      state.visited = new Set();
      state.heartbeatStoppedForScene = false;
      renderScene();
    }
  }
  updateCaption();
  updateProgressUI();
  updateHeartbeat();
}

async function startOrResume() {
  if (state.playback === 'intermission' || state.playback === 'ended') return;
  if (!state.started) {
    state.started = true;
    audio.currentTime = state.scenes[0].startMs / 1000;
    ui.intro.classList.add('is-hidden');
  }
  void prepareHeartbeatAudio();
  try {
    await audio.play();
    state.playback = 'playing';
    updatePlaybackUI();
    updateCaption();
  } catch (error) {
    state.playback = 'paused';
    updatePlaybackUI();
    showToast('旁白無法播放。請確認音訊檔存在，或再按一次播放。');
  }
}

function pauseAudio() {
  audio.pause();
  state.playback = 'paused';
  updatePlaybackUI();
}

function togglePlayback() {
  if (state.playback === 'playing') pauseAudio();
  else startOrResume();
}

async function continueStory() {
  if (ui.continueButton.disabled) return;
  if (state.sceneIndex >= state.scenes.length - 1) {
    state.playback = 'ended';
    ui.scenePrompt.textContent = t('quiet');
    stopHeartbeat();
    $('#ending-overlay').hidden = false;
    ui.continueButton.disabled = true;
    ui.continueButton.setAttribute('aria-label', '故事已完成');
    updatePlaybackUI();
    return;
  }
  state.sceneIndex += 1;
  state.visited = new Set();
  state.heartbeatStoppedForScene = false;
  const nextScene = state.scenes[state.sceneIndex];
  audio.currentTime = nextScene.startMs / 1000;
  state.playback = 'playing';
  renderScene();
  void prepareHeartbeatAudio();
  try {
    await audio.play();
  } catch (error) {
    state.playback = 'paused';
    showToast('按播放鍵繼續旁白。');
  }
  updatePlaybackUI();
  updateCaption();
}

function replayScene() {
  const scene = state.scenes[state.sceneIndex];
  if (!scene || !state.started) return;
  audio.currentTime = scene.startMs / 1000;
  state.heartbeatStoppedForScene = false;
  if (state.playback === 'intermission' || state.playback === 'ended') state.playback = 'paused';
  updateCaption();
  updateProgressUI();
  startOrResume();
}

function setLanguage(language) {
  state.language = language;
  const isZh = language === 'zh';
  document.documentElement.lang = isZh ? 'zh-Hant' : 'en';
  $('#lang-zh').classList.toggle('active', isZh);
  $('#lang-en').classList.toggle('active', !isZh);
  $('#lang-zh').setAttribute('aria-pressed', String(isZh));
  $('#lang-en').setAttribute('aria-pressed', String(!isZh));
  ui.captionCopy.classList.toggle('show-en', !isZh);
  const copy = UI_COPY[language];
  $('#intro-language').textContent = isZh ? 'EN' : '繁中';
  $('#ending-language').textContent = isZh ? 'EN' : '繁中';
  $('#intro-overline').textContent = isZh ? '互動故事' : 'AN INTERACTIVE STORY';
  $('#intro-title').innerHTML = copy.introTitle;
  $('#intro-body').textContent = copy.introBody;
  $('#intro-footnote').textContent = copy.introFoot;
  $('#start-button').querySelector('span').textContent = copy.enter;
  $('#ending-overline').textContent = isZh ? '故事完結' : 'STORY COMPLETE';
  $('#ending-title').textContent = copy.thanks;
  $('#ending-copy').textContent = copy.ending;
  $('#sources-heading').textContent = copy.sources;
  $('#source-original').textContent = copy.original;
  $('#source-translation').textContent = copy.translation;
  $('#source-audio').textContent = copy.performance;
  $('#restart-button').firstChild.textContent = `${copy.restart} `;
  $('.masthead-meta span:nth-child(2)').textContent = copy.interactive;
  $('#story-title').textContent = isZh ? '告密的心' : 'The Tell-Tale Heart';
  $('.chapter-counter').setAttribute('aria-label', isZh ? '目前章節' : 'Current chapter');
  $('.wordmark').setAttribute('aria-label', isZh ? '告密的心，回到開頭' : 'The Tell-Tale Heart, back to the beginning');
  $('.footer-note span:first-child').textContent = isZh ? '建議配戴耳機' : 'Headphones recommended';
  $('.footer-note span:last-child').innerHTML = isZh ? '直式體驗 <b>·</b> 8 幕' : 'PORTRAIT <b>·</b> 8 CHAPTERS';
  $('.page-footer span:first-child').textContent = isZh ? '改編自 EDGAR ALLAN POE 原著' : 'BASED ON THE STORY BY EDGAR ALLAN POE';
  $('.story-subtitle').innerHTML = 'THE TELL-TALE HEART <span>—</span> ' + (isZh ? '互動故事' : 'INTERACTIVE STORY');
  $('.scene-frame').setAttribute('aria-label', copy.scene);
  $('#hotspots').setAttribute('aria-label', copy.investigate);
  $('.narration-panel').setAttribute('aria-label', copy.narration);
  ui.soundToggle.setAttribute('aria-label', state.muted ? copy.soundOn : copy.soundOff);
  ui.soundToggle.title = state.muted ? copy.soundOn : copy.soundOff;
  ui.previousButton.setAttribute('aria-label', copy.replay);
  $('#progress-slider').setAttribute('aria-label', isZh ? '目前章節音訊進度' : 'Current chapter audio progress');
  $('#caption-toggle').setAttribute('aria-label', isZh ? '字幕開關' : 'Toggle captions');
  if (state.toastMeta && ui.toast.classList.contains('is-visible')) {
    const { sceneIndex, targetIndex } = state.toastMeta;
    const target = state.scenes[sceneIndex]?.discoveries[targetIndex];
    if (target) ui.toast.textContent = isZh ? target.note : EN_NOTES[sceneIndex][targetIndex];
  }
  if (state.scenes.length) renderScene();
  if (state.scenes.length) {
    updatePlaybackUI();
    updateCaption();
  }
}

function restartStory() {
  audio.pause();
  stopHeartbeat();
  state.sceneIndex = 0;
  state.visited = new Set();
  state.currentCue = null;
  state.started = false;
  state.playback = 'ready';
  state.heartbeatStoppedForScene = false;
  audio.currentTime = state.scenes[0]?.startMs / 1000 || 0;
  $('#ending-overlay').hidden = true;
  ui.intro.classList.remove('is-hidden');
  renderScene();
  updatePlaybackUI();
  updateCaption();
}

function loadScript() {
  const bundledCues = window.TELL_TALE_SCRIPT;
  const cuesRequest = Array.isArray(bundledCues)
    ? Promise.resolve(bundledCues)
    : fetch('/assets/data/script.json').then((response) => {
      if (!response.ok) throw new Error(`script.json: ${response.status}`);
      return response.json();
    });

  cuesRequest
    .then((cues) => {
      state.cues = cues;
      state.scenes = buildScenes(cues);
      if (state.scenes.some((scene) => scene.cues.length === 0 || scene.endMs <= scene.startMs)) {
        throw new Error('故事資料缺少場景或音訊時間');
      }
      renderScene();
      updateCaption();
      updatePlaybackUI();
      ui.startButton.disabled = false;
      ui.startButton.querySelector('span').textContent = t('enter');
    })
    .catch((error) => {
      console.error(error);
      ui.scenePrompt.textContent = '無法載入故事資料，請用專案內的本機伺服器開啟遊戲。';
      ui.cueNote.textContent = '請確認 assets/data/script.json 可正常讀取';
      ui.startButton.disabled = true;
      showToast('無法載入劇本資料；請確認伺服器從專案根目錄啟動。');
    });
}

ui.startButton.addEventListener('click', startOrResume);
ui.playButton.addEventListener('click', togglePlayback);
ui.continueButton.addEventListener('click', continueStory);
ui.previousButton.addEventListener('click', replayScene);
$('#lang-zh').addEventListener('click', () => setLanguage('zh'));
$('#lang-en').addEventListener('click', () => setLanguage('en'));
$('#intro-language').addEventListener('click', () => setLanguage(state.language === 'en' ? 'zh' : 'en'));
$('#ending-language').addEventListener('click', () => setLanguage(state.language === 'en' ? 'zh' : 'en'));
$('#restart-button').addEventListener('click', restartStory);
$('#caption-toggle').addEventListener('click', (event) => {
  state.captions = !state.captions;
  ui.captionCopy.classList.toggle('captions-hidden', !state.captions);
  event.currentTarget.classList.toggle('active', state.captions);
  event.currentTarget.setAttribute('aria-pressed', String(state.captions));
});
ui.soundToggle.addEventListener('click', () => {
  state.muted = !state.muted;
  audio.muted = state.muted;
  if (heartbeatMaster && heartbeatContext) {
    heartbeatMaster.gain.setTargetAtTime(state.muted ? 0 : 0.46, heartbeatContext.currentTime, 0.025);
  }
  ui.soundToggle.classList.toggle('is-muted', state.muted);
  ui.soundToggle.setAttribute('aria-label', state.muted ? t('soundOn') : t('soundOff'));
  ui.soundToggle.title = state.muted ? t('soundOn') : t('soundOff');
});
ui.progress.addEventListener('input', () => {
  state.scrubbing = true;
  if (!state.started) return;
  audio.currentTime = Number(ui.progress.value);
  updateCaption();
  updateProgressUI();
});
ui.progress.addEventListener('change', () => { state.scrubbing = false; });
audio.addEventListener('timeupdate', onTimeUpdate);
audio.addEventListener('loadedmetadata', updateProgressUI);
audio.addEventListener('play', () => { if (state.playback !== 'intermission') state.playback = 'playing'; updatePlaybackUI(); });
audio.addEventListener('pause', () => { if (state.playback === 'playing') state.playback = 'paused'; updatePlaybackUI(); });
audio.addEventListener('error', () => showToast(t('audioError')));

setLanguage(state.language);
loadScript();
