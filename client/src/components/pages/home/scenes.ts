export const W = 320;
export const H = 240;
const TAU = Math.PI * 2;

/** Four home videos drawn in code: each takes the time in seconds. */
export function createScenes(g: CanvasRenderingContext2D) {
  const rnd = (i: number) => {
    const x = Math.sin(i * 127.1) * 43758.5453;
    return x - Math.floor(x);
  };
  function sky(...stops: [number, string][]) {
    const gr = g.createLinearGradient(0, 0, 0, H);
    stops.forEach(([p, c]) => gr.addColorStop(p, c));
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
  }
  function halo(x: number, y: number, r: number, rgb: string, a: number) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function disc(x: number, y: number, r: number, c: string) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
  function hills(
    base: number,
    amp: number,
    k: number,
    seed: number,
    c: string,
  ) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(-10, H);
    for (let x = -10; x <= W + 10; x += 5)
      g.lineTo(
        x,
        base -
          amp *
            (Math.sin(x * k + seed) + 0.5 * Math.sin(x * k * 2.3 + seed * 2)),
      );
    g.lineTo(W + 10, H);
    g.fill();
  }

  function sea(t: number) {
    sky([0, "#5B4A78"], [0.3, "#D9725A"], [0.56, "#F7C46C"]);
    halo(200, 118, 110, "255,225,150", 0.8);
    disc(200, 118, 25, "#FFF0BE");
    g.fillStyle = "#3B4A66";
    g.fillRect(0, 134, W, H);
    for (let i = 0; i < 58; i++) {
      const y = 136 + i * 1.25,
        w = (6 + i * 0.7) * (0.5 + 0.5 * Math.sin(t * 2 + i * 1.7));
      g.fillStyle = `rgba(255,205,130,${0.75 - i * 0.008})`;
      g.fillRect(
        200 - w + Math.sin(t + i * 2.1) * (4 + i * 0.3),
        y,
        w * 2,
        1.2,
      );
    }
    hills(132, 5, 0.035, 1, "rgba(70,52,84,.55)");
    g.fillStyle = "#3B4A66";
    g.fillRect(0, 140, 90, 8);
    const edge = 208 + Math.sin(t * 0.8) * 6;
    g.fillStyle = "#F3DDBD";
    g.beginPath();
    g.moveTo(0, edge - 5);
    for (let x = 0; x <= W; x += 8)
      g.lineTo(x, edge - 4 + Math.sin(x * 0.04 + t) * 3);
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.fill();
    g.fillStyle = "#9C6B50";
    g.beginPath();
    g.moveTo(0, edge);
    for (let x = 0; x <= W; x += 8)
      g.lineTo(x, edge + Math.sin(x * 0.04 + t) * 3);
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.fill();
    // two people looking at the water
    [
      [150, 1],
      [170, 0.72],
    ].forEach(([x, s]) => {
      disc(x, 218 - 47 * s, 5.5 * s, "#2A1D26");
      g.fillStyle = "#2A1D26";
      g.beginPath();
      g.moveTo(x - 5 * s, 218 - 40 * s);
      g.lineTo(x + 5 * s, 218 - 40 * s);
      g.lineTo(x + 8 * s, 218 - 16 * s);
      g.lineTo(x - 8 * s, 218 - 16 * s);
      g.fill();
      g.fillRect(x - 4 * s, 218 - 17 * s, 3 * s, 17 * s);
      g.fillRect(x + 1 * s, 218 - 17 * s, 3 * s, 17 * s);
    });
    g.strokeStyle = "#4A3348";
    g.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const x = ((t * 9 + i * 37) % 380) - 30,
        y = 50 + i * 9 + Math.sin(t + i) * 4,
        f = 3 + Math.sin(t * 6 + i) * 2;
      g.beginPath();
      g.moveTo(x - 7, y - f);
      g.lineTo(x, y);
      g.lineTo(x + 7, y - f);
      g.stroke();
    }
  }
  function road(t: number) {
    const hz = 122 + Math.sin(t * 7) * 0.8;
    sky([0, "#2C4A66"], [0.32, "#7A8E95"], [0.52, "#F2B277"]);
    halo(110, hz - 4, 90, "255,220,160", 0.7);
    hills(hz - 6, 13, 0.021, t * 0.02 + 2, "#5D6478");
    hills(hz + 1, 7, 0.035, t * 0.05, "#474B4F");
    g.fillStyle = "#7C6A3E";
    g.fillRect(0, hz, W, H);
    for (let i = 0; i < 16; i++) {
      const z = (i / 16 + t * 0.35) % 1,
        y = hz + z * z * 120;
      g.fillStyle = "rgba(58,46,24,.25)";
      g.fillRect(0, y, W, 1 + z * 7);
    }
    g.fillStyle = "#3A3836";
    g.beginPath();
    g.moveTo(157, hz);
    g.lineTo(163, hz);
    g.lineTo(330, H);
    g.lineTo(-10, H);
    g.fill();
    for (let i = 0; i < 8; i++) {
      const z = (i / 8 + t * 0.35) % 1,
        y = hz + z * z * 120,
        w = 0.5 + z * z * 7;
      g.fillStyle = "#EBCB7A";
      g.fillRect(160 - w / 2, y, w, 1 + z * z * 17);
    }
    for (let i = 0; i < 5; i++) {
      const z = (i / 5 + t * 0.35) % 1,
        k = z * z,
        x = 168 + k * 210,
        y = hz + k * 90,
        h = 4 + k * 190;
      g.fillStyle = "#2B2422";
      g.fillRect(x, y - h, 1 + k * 7, h);
      g.fillRect(x - k * 24, y - h * 0.9, 1 + k * 54, 1 + k * 4);
    }
    // dashboard
    g.fillStyle = "#17110F";
    g.beginPath();
    g.moveTo(0, 214);
    g.quadraticCurveTo(160, 194, W, 214);
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.fill();
    g.strokeStyle = "#0B0807";
    g.lineWidth = 8;
    g.beginPath();
    g.arc(86, 252, 48, Math.PI, TAU);
    g.stroke();
  }
  function cake(t: number) {
    sky([0, "#2A1420"], [1, "#4A2018"]);
    for (let i = 0; i < 16; i++)
      disc(
        rnd(i) * W,
        18 + rnd(i + 40) * 95,
        6 + rnd(i + 9) * 11,
        ["rgba(245,197,66,.17)", "rgba(228,67,43,.2)", "rgba(43,175,170,.17)"][
          i % 3
        ],
      );
    const f = 1 + Math.sin(t * 11) * 0.06 + Math.sin(t * 17) * 0.05;
    halo(160, 100, 155 * f, "255,170,70", 0.7);
    g.fillStyle = "#7A3A24";
    g.fillRect(0, 200, W, 40);
    const tier = (
      x: number,
      y: number,
      w: number,
      h: number,
      side: string,
      top: string,
    ) => {
      g.fillStyle = side;
      g.fillRect(x - w, y, w * 2, h);
      g.beginPath();
      g.ellipse(x, y + h, w, 10, 0, 0, TAU);
      g.fill();
      g.fillStyle = top;
      g.beginPath();
      g.ellipse(x, y, w, 10, 0, 0, TAU);
      g.fill();
    };
    g.fillStyle = "#D9C7AC";
    g.beginPath();
    g.ellipse(160, 207, 98, 14, 0, 0, TAU);
    g.fill();
    tier(160, 156, 74, 44, "#C96F5E", "#F6DDBB");
    g.fillStyle = "#F6DDBB";
    for (let i = 0; i < 9; i++) {
      const x = 94 + i * 16.5;
      g.beginPath();
      g.ellipse(
        x,
        163 + Math.sin((i / 8) * Math.PI) * 5,
        9,
        8 + rnd(i) * 7,
        0,
        0,
        TAU,
      );
      g.fill();
    }
    for (let i = 0; i < 7; i++) {
      const x = 108 + i * 17.3,
        y = 154 + Math.sin((i / 6) * Math.PI) * 5,
        s = Math.sin(t * 9 + i * 2) * 1.5;
      g.fillStyle = ["#2BAFAA", "#F5C542", "#E4432B"][i % 3];
      g.fillRect(x - 2, y - 30, 4, 30);
      halo(x, y - 38, 20, "255,210,110", 0.75);
      g.fillStyle = "#FFF3C4";
      g.beginPath();
      g.moveTo(x - 3, y - 34);
      g.quadraticCurveTo(x - 3, y - 41, x + s, y - 47);
      g.quadraticCurveTo(x + 4, y - 40, x + 3, y - 34);
      g.fill();
    }
  }
  function snow(t: number) {
    sky([0, "#121C38"], [0.75, "#3F5680"]);
    disc(262, 48, 13, "#E8E6D4");
    halo(262, 48, 50, "220,225,235", 0.35);
    hills(166, 9, 0.02, 4, "#5F789E");
    hills(190, 5, 0.024, 1, "#BFD0E2");
    const fir = (x: number, y: number, s: number) => {
      g.fillStyle = "#1B3038";
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(x, y - s * (1 - i * 0.22));
        g.lineTo(x + s * (0.2 + i * 0.08), y - s * (0.52 - i * 0.24));
        g.lineTo(x - s * (0.2 + i * 0.08), y - s * (0.52 - i * 0.24));
        g.fill();
      }
    };
    fir(38, 194, 84);
    fir(72, 198, 58);
    fir(290, 198, 92);
    g.fillStyle = "#4A2E2A";
    g.fillRect(122, 140, 100, 56);
    g.fillStyle = "#6A3A30";
    g.fillRect(196, 96, 12, 28);
    g.fillStyle = "#DCE6F0";
    g.beginPath();
    g.moveTo(110, 144);
    g.lineTo(172, 100);
    g.lineTo(234, 144);
    g.fill();
    halo(172, 172, 80, "255,190,90", 0.4);
    g.fillStyle = "#FFD27A";
    g.fillRect(134, 154, 20, 20);
    g.fillRect(190, 154, 20, 20);
    g.fillStyle = "#2B1A18";
    g.fillRect(163, 158, 18, 38);
    g.fillRect(143, 154, 2, 20);
    g.fillRect(199, 154, 2, 20);
    for (let i = 0; i < 17; i++)
      disc(
        114 + i * 7.2,
        146 + (i % 2) * 2,
        1.7,
        Math.floor(t * 2 + i) % 3
          ? ["#E4432B", "#F5C542", "#2BAFAA"][i % 3]
          : "#5a4a48",
      );
    for (let i = 0; i < 6; i++)
      disc(
        202 + Math.sin(t * 0.6 + i) * 4 + i * 2,
        92 - ((t * 7 + i * 10) % 60),
        4 + i * 0.8,
        "rgba(210,220,235,.13)",
      );
    for (let i = 0; i < 100; i++) {
      const s = 0.6 + rnd(i) * 1.5;
      disc(
        (rnd(i + 7) * W + Math.sin(t * 0.8 + i) * 9 + W) % W,
        (rnd(i + 99) * H + t * 17 * s) % H,
        s,
        "rgba(245,248,255,.85)",
      );
    }
  }

  return { sea, road, cake, snow };
}

export type Scene = keyof ReturnType<typeof createScenes>;
