/* Registro das animações + metadados de categorias */
window.LAB = {
  animations: [],
  categories: {
    particulas: { label: 'Partículas & Física', hue: 160 },
    shaders: { label: 'Shaders & GLSL', hue: 275 },
    '3d': { label: '3D em tempo real', hue: 205 },
    generativo: { label: 'Generativo & Procedural', hue: 40 },
    ui: { label: 'CSS & Interface', hue: 330 },
  },
  levels: ['Iniciante', 'Básico', 'Intermediário', 'Avançado', 'Especialista'],
  perf: { leve: 'Leve', moderado: 'Moderado', intenso: 'Intenso (GPU)' },
  register(def) { this.animations.push(def); },
  get(id) { return this.animations.find((a) => a.id === id); },
  defaults(def) {
    const P = {};
    def.params.forEach((p) => { P[p.key] = p.value; });
    return P;
  },
};
