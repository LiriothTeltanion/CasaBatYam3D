// Bat Yam. All four plot meshes use the same survey, in metres.
// Edit their decoded vertex buffers, never the source files or the navigation map.
export const privateGarden = new URLSearchParams(globalThis.location?.search).get('clasico') !== '1';

const runs = [[-9.20, -.80, 79], [1.16, 4.98, 36]];
export function raiseBoundary(mesh, materials) {
  if (!privateGarden || mesh.zona !== 'parcela' || mesh.clase !== 'casa') return;
  const [p, n, , tint] = mesh.datos, [ox, oy, oz] = mesh.lo, scale = mesh.k / 65535;
  const wood = materials.indexOf('teca'), paint = materials.indexOf('paint');
  const stone = materials.indexOf('kurkar'), plaster = materials.indexOf('estuco');
  for (let i = 0; i < p.length; i += 4) {
    const x = ox + p[i] * scale, y = oy + p[i + 1] * scale, z = oz + p[i + 2] * scale;
    const mat = n[i + 3];
    let lift = 0;
    // The seaward returns step down at -5.025. Keep those, the glass and the planters low.
    if ((mat === plaster || mat === stone) && Math.abs(x) > 9.20 && z > -5.04 && y > 1.38) lift = .40;
    if (mat === stone && Math.abs(Math.abs(x - .18) - .88) < .19 && z > 7.51 && z < 7.93 && y > 1.48) lift = .30;
    if (mat === wood && z > 7.425 && z < 7.455 && (x < -.78 || x > 1.14)) {
      // Keep the bevels and batten spacing. The wider boards leave a 21–22 mm air gap.
      const [start, end, count] = runs[x < 0 ? 0 : 1], pitch = (end - start) / count;
      const index = Math.floor((x - start) / pitch), centre = start + (index + .5) * pitch;
      p[i] += Math.round(Math.sign(x - centre) * .011 / scale);
      const warmth = .98 + .044 * Math.sin(index * 34.7);
      for (let j = 0; j < 3; j++) tint[i+j] = Math.round(tint[i+j] * warmth);
      if (y > 1.25) lift = .42;
    }
    // Support posts and upper crossbar, then the open gate along its original axis.
    if (mat === paint && z > 7.35 && z < 7.431 && y > 1.11 && (x < -.76 || x > 1.12)) lift = .42;
    if ((mat === paint || mat === wood) && x > -.56 && x < .17 && z > 6.44 && z < 7.74 && y > 1.31) lift = .36;
    p[i + 1] += Math.round(lift / scale);
  }
  mesh.caja[1] = 1.88 - oy;
}

// One indexed batch using the same material table, texture arrays, sun, exposure and cutaway.
// The metadata of the original parcel remains available when Ultra swaps its geometry.
export function fitJoinery(T, scene, material, materials, lite) {
  if (!privateGarden || !material) return;
  const cube = new T.BoxGeometry(), { position: vertices, normal } = cube.attributes;
  const positions = [], normals = [], tints = [], uv = [], indices = [];
  function block(type, rgb, x,y,z,w,h,d) {
    const id = materials.indexOf(type), start = positions.length / 3;
    for (let i=0; i<vertices.count; ++i) {
      const X = x + w * vertices.getX(i), Y = y + h * vertices.getY(i), Z = z + d * vertices.getZ(i);
      const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
      positions.push(X,Y,Z);
      normals.push(nx,ny,nz,id/127);
      tints.push(...rgb, type === 'metal' ? 150 : 235);
      uv.push(nx ? Z : X, ny ? Z : Y);
    }
    for (const i of cube.index.array) indices.push(start + i);
  }
  const bronze = [80,63,49], brass = [194,151,93], teak = [232,218,198];
  for (const [a,b] of runs) {
    const x = (a+b)/2, width = b-a+.052;
    block('metal',bronze,x,1.727,7.402,width,.022,.125);
    block('teca',teak,x,1.749,7.402,width+.008,.022,.118);
    if (!lite) {
      const bays = Math.round(width / 1.38);
      for (let i=0;i<=bays;i++) {
        const x = a + i*(b-a)/bays;
        block('metal',bronze,x,1.075,7.461,.047,1.283,.019);
        for (const y of [.49,1.59]) block('metal',brass,x,y,7.474,.028,.028,.009);
      }
    }
  }
  for (const x of [-.70,1.06]) {
    block('metal',bronze,x,1.803,7.72,.318,.028,.358);
    block('metal',bronze,x,1.614,7.904,.164,.148,.034);
    block('metal',brass,x,1.614,7.925,.126,.106,.013);
    block('glow',[164,104,58],x,1.614,7.935,.093,.071,.011);
    block('metal',bronze,x,1.622,7.946,.106,.019,.017);
  }
  for (const sign of [-1,1]) {
    block('metal',bronze,sign*9.35,1.804,1.55,.245,.022,13.12);
    if (!lite) block('metal',brass,sign*9.35,1.817,1.55,.248,.006,13.12);
  }
  // A ceramic sleeve and soil conceal the plain cube under each climbing plant.
  // Keep the shape inside the existing planter clearance, including on phones.
  for (const x of [-3.51,1.73]) {
    const clay = [214,135,97], edge = [245,174,129];
    block('estuco',clay,x,.194,7.08,.315,.387,.315);
    block('tierra',[181,168,149],x,.390,7.08,.316,.007,.316);
    for (const side of [-1,1]) {
      block('estuco',edge,x,.393,7.08+side*.157,.332,.04,.018);
      block('estuco',edge,x+side*.157,.393,7.08,.018,.04,.296);
    }
    if (!lite) {
      block('metal',bronze,x,.039,7.08,.321,.045,.321);
      block('metal',brass,x,.339,7.08,.319,.006,.319);
      for (let j=-3;j<=3;++j) {
        block('estuco',clay,x-.158,.195,7.08+j*.041,.008,.263,.019);
        block('estuco',clay,x+j*.041,.195,6.922,.019,.263,.008);
      }
    }
  }
  cube.dispose();
  const g = new T.BufferGeometry(), mesh = new T.Mesh(g, material);
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,4));
  g.setAttribute('nm',g.attributes.normal);
  g.setAttribute('tin',new T.Uint8BufferAttribute(tints,4,true));
  g.setAttribute('tuv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('luv',new T.BufferAttribute(new Uint16Array(uv.length),2,true));
  g.setIndex(indices);
  mesh.name = 'Teak lattice';
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}

