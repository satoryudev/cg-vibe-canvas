// AIが生成したCGコードのサンプル集。
// すべて scene / THREE / setUpdate を使う「contract」に従う。
// 末尾の「破綻例」は、生成AIが空間把握でミスする様子を示し、
// 「生成AIが出力する3Dの正確性の検証」という研究テーマに繋げるための例。

export const examples = [
  {
    name: "① 回転する立方体（基本）",
    code: `// 基本のポリゴン + 標準マテリアル + 影
const cube = new THREE.Mesh(
  new THREE.BoxGeometry(1.5, 1.5, 1.5),
  new THREE.MeshStandardMaterial({ color: 0x4f9dff, roughness: 0.4, metalness: 0.1 })
);
cube.position.y = 1;
cube.castShadow = true;
scene.add(cube);

setUpdate((t) => {
  cube.rotation.x = t * 0.6;
  cube.rotation.y = t * 0.9;
});`,
  },
  {
    name: "② 赤い屋根の家（ポリゴンの組み合わせ）",
    code: `// プリミティブを組み合わせて「家」を作る
const cream = new THREE.MeshStandardMaterial({ color: 0xf0e6d2 });
const red   = new THREE.MeshStandardMaterial({ color: 0xc0392b });
const brown = new THREE.MeshStandardMaterial({ color: 0x6b4423 });

const wall = new THREE.Mesh(new THREE.BoxGeometry(2, 1.5, 2), cream);
wall.position.y = 0.75; wall.castShadow = true; scene.add(wall);

const roof = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.2, 4), red);
roof.position.y = 2.1; roof.rotation.y = Math.PI / 4; roof.castShadow = true; scene.add(roof);

const door = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.06), brown);
door.position.set(0, 0.45, 1.01); scene.add(door);`,
  },
  {
    name: "③ 波打つ地形（プロシージャル + 影）",
    code: `// 頂点を sin/cos で持ち上げて地形を作り、毎フレーム波立たせる
const geo = new THREE.PlaneGeometry(10, 10, 60, 60);
const mat = new THREE.MeshStandardMaterial({ color: 0x3a7d44, side: THREE.DoubleSide });
const terrain = new THREE.Mesh(geo, mat);
terrain.rotation.x = -Math.PI / 2;
terrain.receiveShadow = true;
scene.add(terrain);

setUpdate((t) => {
  const p = terrain.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, Math.sin(x * 0.8 + t) * Math.cos(y * 0.8 + t) * 0.6);
  }
  p.needsUpdate = true;
  terrain.geometry.computeVertexNormals();
});`,
  },
  {
    name: "④ トーラスノット（金属マテリアル + 点光源）",
    code: `// 質感（roughness/metalness）と追加ライトで魅せる
const knot = new THREE.Mesh(
  new THREE.TorusKnotGeometry(1, 0.32, 180, 32),
  new THREE.MeshStandardMaterial({ color: 0xff5fa2, roughness: 0.2, metalness: 0.6 })
);
knot.position.y = 1.2;
knot.castShadow = true;
scene.add(knot);

const glow = new THREE.PointLight(0x66ccff, 40, 60);
glow.position.set(-4, 3, 4);
scene.add(glow);

setUpdate((t) => { knot.rotation.y = t * 0.5; });`,
  },
  {
    name: "⚠️ 破綻例：AIが作った椅子（空間把握ミス）",
    code: `// 「椅子を作って」とAIに頼んだ想定の出力。
// 一見それっぽいが、脚の高さ(y)が座面とバラバラで、
// 宙に浮く脚・突き抜ける脚が出る = 生成AIの空間把握の弱点。
// 「生成AIが出力する3Dの正確性をどう検証・補正するか」が研究の問い。
const purple = new THREE.MeshStandardMaterial({ color: 0x9b59b6 });

const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, 1.2), purple);
seat.position.y = 1; seat.castShadow = true; scene.add(seat);

const back = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 0.15), purple);
back.position.set(0, 1.6, -0.55); back.castShadow = true; scene.add(back);

// AIが脚のy座標を誤って計算した（本来は全脚 y=0.5 で揃うべき）
const legGeo = new THREE.CylinderGeometry(0.08, 0.08, 1);
const legs = [[0.5, 0.5, 0.5], [-0.5, 0.85, 0.5], [0.7, 0.3, -0.7], [-0.5, 0.6, -0.5]];
legs.forEach(([x, y, z]) => {
  const leg = new THREE.Mesh(legGeo, purple);
  leg.position.set(x, y, z); leg.castShadow = true; scene.add(leg);
});`,
  },
];
