// Original StoryFork vector scenes. Every scene is drawn on a 1200 x 480 canvas and is
// purely decorative: the chapter text always carries the story.

import { useI18n } from '../../i18n/i18n-context.js';

// Small deterministic random generator, so stars and particles never move between renders.
function seeded(seed) {
  let value = seed;

  return () => {
    value = (value * 9301 + 49297) % 233280;

    return value / 233280;
  };
}

function Stars({ count = 40, seed = 1, height = 260, color = '#fff8e6' }) {
  const random = seeded(seed);

  return (
    <g fill={color}>
      {Array.from({ length: count }, (_, index) => {
        const size = random() * 1.8 + 0.6;

        return (
          <circle
            key={index}
            className="sc-twinkle"
            style={{ animationDelay: `${(random() * 4).toFixed(2)}s` }}
            cx={(random() * 1200).toFixed(1)}
            cy={(random() * height).toFixed(1)}
            r={size.toFixed(2)}
          />
        );
      })}
    </g>
  );
}

function Sky({ id, top, bottom, mid }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          {mid && <stop offset="0.55" stopColor={mid} />}
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="1200" height="480" fill={`url(#${id}-sky)`} />
    </>
  );
}

function Glow({ id, cx, cy, r, color, opacity = 0.55, pulse = true }) {
  const gradientId = `${id}-glow-${cx}-${cy}-${color.replace('#', '')}`;

  return (
    <>
      <defs>
        <radialGradient id={gradientId}>
          <stop offset="0" stopColor={color} stopOpacity={opacity} />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle
        className={pulse ? 'sc-glow' : undefined}
        cx={cx}
        cy={cy}
        r={r}
        fill={`url(#${gradientId})`}
      />
    </>
  );
}

function Moon({ id, cx, cy, r = 46, color = '#f8edcd' }) {
  return (
    <>
      <Glow id={id} cx={cx} cy={cy} r={r * 3} color={color} opacity={0.35} pulse={false} />
      <circle cx={cx} cy={cy} r={r} fill={color} />
      <circle cx={cx - r * 0.3} cy={cy - r * 0.2} r={r * 0.16} fill="#000" opacity="0.06" />
      <circle cx={cx + r * 0.25} cy={cy + r * 0.3} r={r * 0.1} fill="#000" opacity="0.05" />
    </>
  );
}

function Lantern({ id, x, y, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <Glow id={id} cx={0} cy={0} r={70} color="#ffc768" opacity={0.7} />
      <path d="M-9 -22h18l-3 -6h-12z" fill="#3b2c35" />
      <rect
        x="-11"
        y="-22"
        width="22"
        height="30"
        rx="4"
        fill="#ffd98a"
        stroke="#3b2c35"
        strokeWidth="3"
      />
      <path d="M-11 -7h22M0 -22v30" stroke="#3b2c35" strokeWidth="2" />
      <rect x="-13" y="8" width="26" height="5" rx="2" fill="#3b2c35" />
    </g>
  );
}

function Houses({
  y = 360,
  color = '#3a2a3f',
  windows = '#ffd27a',
  seed = 3,
  from = 0,
  to = 1200,
}) {
  const random = seeded(seed);
  const houses = [];
  let x = from;

  while (x < to) {
    const width = 70 + random() * 60;
    const height = 50 + random() * 60;
    houses.push({ x, width, height, roof: 24 + random() * 24, lit: random() });
    x += width + 6;
  }

  return (
    <g>
      {houses.map((house, index) => (
        <g key={index}>
          <path
            d={`M${house.x} ${y}V${y - house.height}l${house.width / 2} ${-house.roof}l${house.width / 2} ${house.roof}V${y}Z`}
            fill={color}
          />
          {house.lit > 0.35 && (
            <rect
              className="sc-flicker"
              style={{ animationDelay: `${(house.lit * 5).toFixed(2)}s` }}
              x={house.x + house.width / 2 - 9}
              y={y - house.height + 16}
              width="18"
              height="20"
              rx="2"
              fill={windows}
            />
          )}
        </g>
      ))}
    </g>
  );
}

function BellTower({ x, y, color = '#2c2032', bell = '#d6a24c' }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-44 0V-190H44V0Z" fill={color} />
      <path d="M-56 -190L0 -262L56 -190Z" fill={color} />
      <path d="M-30 -175h60v70h-60z" fill="#1a1220" />
      <g className="sc-sway">
        <path d="M0 -170v14" stroke={bell} strokeWidth="4" />
        <path d="M-20 -118c0-26 8-40 20-40s20 14 20 40l6 6h-52z" fill={bell} />
        <circle cx="0" cy="-108" r="5" fill={bell} />
      </g>
      <g fill="none" stroke={bell} strokeWidth="3" opacity="0.8">
        <circle className="sc-ripple" cx="0" cy="-135" r="40" />
        <circle className="sc-ripple sc-delay-1" cx="0" cy="-135" r="40" />
        <circle className="sc-ripple sc-delay-2" cx="0" cy="-135" r="40" />
      </g>
    </g>
  );
}

function PaperLetters({
  count = 9,
  seed = 5,
  color = '#f7efe0',
  stroke = '#b9a98f',
  area = [0, 1200, 40, 330],
}) {
  const random = seeded(seed);
  const [x1, x2, y1, y2] = area;

  return (
    <g>
      {Array.from({ length: count }, (_, index) => {
        const x = x1 + random() * (x2 - x1);
        const y = y1 + random() * (y2 - y1);
        const rotate = random() * 60 - 30;
        const scale = 0.7 + random() * 0.7;

        return (
          <g
            key={index}
            className="sc-drift"
            style={{
              animationDelay: `${(random() * 6).toFixed(2)}s`,
              animationDuration: `${(7 + random() * 5).toFixed(1)}s`,
            }}
          >
            <g
              transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rotate.toFixed(1)}) scale(${scale.toFixed(2)})`}
            >
              <rect
                x="-18"
                y="-12"
                width="36"
                height="24"
                rx="2"
                fill={color}
                stroke={stroke}
                strokeWidth="2"
              />
              <path d="M-18 -12L0 2L18 -12" fill="none" stroke={stroke} strokeWidth="2" />
            </g>
          </g>
        );
      })}
    </g>
  );
}

function Trees({
  seed = 7,
  y = 400,
  color = '#4f6b58',
  count = 9,
  from = 0,
  to = 1200,
  min = 120,
  max = 220,
}) {
  const random = seeded(seed);

  return (
    <g fill={color}>
      {Array.from({ length: count }, (_, index) => {
        const x = from + ((to - from) / count) * index + random() * 60;
        const height = min + random() * (max - min);
        const width = height * 0.42;

        return (
          <path
            key={index}
            d={`M${x.toFixed(1)} ${y - height}l${width} ${height}h${-width * 2}Z`}
          />
        );
      })}
    </g>
  );
}

function Particles({
  count = 18,
  seed = 11,
  color = '#ffd98a',
  area = [0, 1200, 200, 460],
  className = 'sc-rise',
}) {
  const random = seeded(seed);
  const [x1, x2, y1, y2] = area;

  return (
    <g fill={color}>
      {Array.from({ length: count }, (_, index) => (
        <circle
          key={index}
          className={className}
          style={{
            animationDelay: `${(random() * 8).toFixed(2)}s`,
            animationDuration: `${(6 + random() * 6).toFixed(1)}s`,
          }}
          cx={(x1 + random() * (x2 - x1)).toFixed(1)}
          cy={(y1 + random() * (y2 - y1)).toFixed(1)}
          r={(1.2 + random() * 2.4).toFixed(2)}
        />
      ))}
    </g>
  );
}

function Village({ id }) {
  return (
    <>
      <Sky id={id} top="#2b2145" mid="#7a4a6e" bottom="#e9a06b" />
      <Stars seed={2} count={45} height={200} />
      <Moon id={id} cx={980} cy={92} r={40} />
      <path d="M0 330Q300 270 600 320T1200 300V480H0Z" fill="#5c3f5f" />
      <Houses y={392} color="#3a2a3f" seed={4} from={0} to={470} />
      <Houses y={392} color="#3a2a3f" seed={9} from={760} to={1200} />
      <BellTower x={610} y={392} />
      <path d="M0 392H1200V480H0Z" fill="#2c2032" />
      <path d="M560 480L600 392M680 480L640 392" stroke="#4a3550" strokeWidth="6" />
      <path d="M330 480Q420 430 600 405Q780 430 880 480" fill="#3a2a3f" />
      <Lantern id={id} x={470} y={430} scale={1.1} />
      <path d="M470 443V480" stroke="#1a1220" strokeWidth="5" />
      <Particles seed={14} count={14} color="#ffd98a" area={[300, 900, 300, 470]} />
    </>
  );
}

function Forest({ id }) {
  return (
    <>
      <Sky id={id} top="#1f3a3a" mid="#4c6e62" bottom="#c9d3b4" />
      <Stars seed={21} count={25} height={150} color="#f8edcd" />
      <Moon id={id} cx={850} cy={110} r={56} />
      <Trees seed={22} y={360} color="#3b5a4c" count={11} min={140} max={240} />
      <path d="M0 360Q300 320 600 350T1200 340V480H0Z" fill="#8fa287" />
      <path
        d="M520 480Q470 420 600 380Q700 350 660 330"
        fill="none"
        stroke="#f8edcd"
        strokeWidth="38"
        strokeLinecap="round"
      />
      <Trees seed={23} y={480} color="#2c4639" count={7} min={200} max={300} />
      <PaperLetters seed={24} count={12} area={[80, 1120, 60, 330]} />
      <Lantern id={id} x={640} y={340} scale={0.8} />
    </>
  );
}

function Wolf({ id }) {
  return (
    <>
      <Sky id={id} top="#1d2b3a" mid="#3d5868" bottom="#a9b8a7" />
      <Stars seed={31} count={35} height={200} />
      <Moon id={id} cx={240} cy={100} r={50} />
      <Trees seed={32} y={350} color="#2f4a43" count={10} min={130} max={220} />
      <path d="M0 350Q600 300 1200 350V480H0Z" fill="#6d8577" />
      <g transform="translate(600 410)">
        <ellipse cx="0" cy="10" rx="170" ry="14" fill="#000" opacity="0.18" />
        <g className="sc-breathe" stroke="#9c8c74" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M-150 0L-110 -70L-30 -90L60 -80L110 -40L120 0Z" fill="#f2eadb" />
          <path
            d="M-110 -70L-60 -10L-30 -90M-30 -90L10 -20L60 -80M60 -80L70 -10L110 -40"
            fill="none"
          />
          <path d="M100 -50L150 -120L165 -150L180 -112L210 -100L190 -60L130 -30Z" fill="#f7f0e2" />
          <path d="M150 -120L160 -90L180 -112M165 -150L172 -126" fill="none" />
          <path d="M-150 0L-200 -40L-185 -2Z" fill="#e9dfcc" />
          <path
            d="M-100 0L-110 30M-40 0L-45 30M60 0L65 30M110 0L120 30"
            strokeWidth="8"
            strokeLinecap="round"
            stroke="#e2d6c0"
          />
        </g>
        <circle cx="182" cy="-98" r="6" fill="#4d7a92" className="sc-glow" />
        <path d="M-60 -60h50M-55 -48h40M-50 -36h48" stroke="#b7a88f" strokeWidth="2" />
      </g>
      <PaperLetters seed={33} count={7} area={[100, 1100, 120, 330]} />
      <Particles
        seed={34}
        count={20}
        color="#e8f3c9"
        area={[0, 1200, 250, 470]}
        className="sc-firefly"
      />
    </>
  );
}

function Tower({ id }) {
  return (
    <>
      <Sky id={id} top="#241a33" bottom="#4b3552" />
      <path d="M0 0H1200V480H0Z" fill="#30243d" opacity="0.5" />
      <path d="M90 0V480M1110 0V480" stroke="#1d1526" strokeWidth="40" />
      <g transform="translate(600 210)">
        <circle r="150" fill="#f4ead2" stroke="#7a5a3a" strokeWidth="14" />
        <circle r="128" fill="none" stroke="#c9b48e" strokeWidth="2" />
        {Array.from({ length: 12 }, (_, index) => (
          <rect
            key={index}
            x="-4"
            y="-122"
            width="8"
            height="20"
            fill="#5c4630"
            transform={`rotate(${index * 30})`}
          />
        ))}
        <path
          className="sc-tick"
          d="M0 0V-98"
          stroke="#3a2a3f"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M0 0L52 30"
          stroke="#c9b48e"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray="4 10"
        />
        <circle r="12" fill="#3a2a3f" />
      </g>
      <path d="M180 360H1020" stroke="#6b4c35" strokeWidth="14" />
      {[230, 330, 430, 770, 870, 970].map((x, index) => (
        <g key={x} transform={`translate(${x} 352)`}>
          <Glow
            id={id}
            cx={0}
            cy={-38}
            r={60}
            color={index % 2 ? '#a6d6ff' : '#ffd98a'}
            opacity={0.6}
          />
          <path
            d="M-24 0V-62q0-10 10-10h28q10 0 10 10V0Z"
            fill="#ffffff"
            opacity="0.25"
            stroke="#e8e0f0"
            strokeWidth="2"
          />
          <rect x="-16" y="-84" width="32" height="10" rx="2" fill="#7a5a3a" />
          <circle
            className="sc-glow"
            cx="0"
            cy="-36"
            r="9"
            fill={index % 2 ? '#cde9ff' : '#ffe2a3'}
          />
        </g>
      ))}
      <path d="M0 400H1200V480H0Z" fill="#1d1526" />
      <Particles seed={41} count={16} color="#ffe2a3" area={[180, 1020, 260, 400]} />
    </>
  );
}

function Rooftops({ id }) {
  return (
    <>
      <Sky id={id} top="#141b33" mid="#2f3760" bottom="#6a5a85" />
      <Stars seed={51} count={60} height={300} />
      <Moon id={id} cx={1020} cy={90} r={52} />
      <g fill="#1f1a30">
        <path d="M0 480V300L120 230L240 300V480Z" />
        <path d="M210 480V330L360 250L510 330V480Z" />
        <path d="M640 480V280L760 210L880 280V480Z" />
        <path d="M860 480V320L1010 260L1200 320V480Z" />
        <rect x="150" y="190" width="34" height="80" />
        <rect x="420" y="220" width="30" height="70" />
        <rect x="960" y="230" width="34" height="70" />
      </g>
      <g transform="translate(560 300)" fill="#272038">
        <path d="M-50 180V-60H50V180Z" />
        <path d="M-64 -60L0 -150L64 -60Z" />
        <path d="M-30 -45h60v60h-60z" fill="#120e1c" />
        <path className="sc-sway" d="M0 -40V40" stroke="#c9a96b" strokeWidth="3" />
      </g>
      <g>
        <Glow id={id} cx={760} cy={300} r={110} color="#ffcf7a" opacity={0.6} />
        <path d="M720 300h80l-10 -28h-60z" fill="#ffd98a" />
      </g>
      <g fill="#cfc4e8" opacity="0.6">
        <path
          className="sc-smoke"
          d="M167 180q-12 -20 4 -36t-4 -34"
          stroke="#cfc4e8"
          strokeWidth="10"
          fill="none"
          strokeLinecap="round"
        />
        <path
          className="sc-smoke sc-delay-2"
          d="M435 210q-12 -20 4 -36t-4 -34"
          stroke="#cfc4e8"
          strokeWidth="9"
          fill="none"
          strokeLinecap="round"
        />
      </g>
      <g className="sc-drift" style={{ animationDuration: '9s' }}>
        <g transform="translate(330 180)">
          <Glow id={id} cx={0} cy={0} r={46} color="#bde4ff" opacity={0.7} />
          <rect x="-14" y="-18" width="28" height="34" rx="6" fill="#e6f4ff" opacity="0.85" />
        </g>
      </g>
    </>
  );
}

function Shattered({ id }) {
  const random = seeded(61);

  return (
    <>
      <Sky id={id} top="#18142a" mid="#2c2545" bottom="#4a4060" />
      <Stars seed={62} count={50} height={420} />
      <Glow id={id} cx={600} cy={260} r={240} color="#b6c8ff" opacity={0.3} pulse={false} />
      <g>
        {Array.from({ length: 16 }, (_, index) => {
          const angle = (index / 16) * Math.PI * 2;
          const distance = 80 + random() * 170;
          const x = 600 + Math.cos(angle) * distance;
          const y = 260 + Math.sin(angle) * distance * 0.7;
          const size = 10 + random() * 26;

          return (
            <path
              key={index}
              className="sc-drift"
              style={{ animationDelay: `${(random() * 5).toFixed(2)}s` }}
              d={`M${x.toFixed(1)} ${(y - size).toFixed(1)}l${(size * 0.6).toFixed(1)} ${(size * 1.4).toFixed(1)}l${(-size * 1.2).toFixed(1)} ${(-size * 0.2).toFixed(1)}Z`}
              fill="#dfe8ff"
              opacity={(0.35 + random() * 0.5).toFixed(2)}
              stroke="#ffffff"
              strokeWidth="1"
            />
          );
        })}
      </g>
      <g fill="none" stroke="#dfe8ff" strokeWidth="2" opacity="0.6">
        <circle className="sc-ripple" cx="600" cy="260" r="60" />
        <circle className="sc-ripple sc-delay-1" cx="600" cy="260" r="60" />
      </g>
      <Houses y={480} color="#120e1c" windows="#3a3352" seed={63} />
    </>
  );
}

function Well({ id }) {
  return (
    <>
      <rect width="1200" height="480" fill="#1b1d2b" />
      <g transform="translate(600 250)">
        {[360, 300, 245, 195, 150, 110].map((r, index) => (
          <ellipse
            key={r}
            rx={r * 1.7}
            ry={r * 0.72}
            fill={['#3a3b4d', '#34354a', '#2d2f44', '#27293e', '#202236', '#1a1c2e'][index]}
            stroke="#4c4e63"
            strokeWidth="3"
          />
        ))}
        <Glow id={id} cx={0} cy={30} r={180} color="#d7e6ff" opacity={0.7} />
        <ellipse rx="150" ry="58" cy="30" fill="#c9d8ef" opacity="0.85" />
        <g fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.8">
          <ellipse className="sc-ripple" cy="30" rx="40" ry="14" />
          <ellipse className="sc-ripple sc-delay-1" cy="30" rx="40" ry="14" />
          <ellipse className="sc-ripple sc-delay-2" cy="30" rx="40" ry="14" />
        </g>
        <g stroke="#a3845c" strokeWidth="5">
          <path d="M-40 -250V40M40 -250V40" />
          {[-220, -180, -140, -100, -60, -20, 20].map((y) => (
            <path key={y} d={`M-40 ${y}H40`} />
          ))}
        </g>
      </g>
      <Particles seed={71} count={22} color="#e7f0ff" area={[350, 850, 150, 360]} />
    </>
  );
}

function Tunnel({ id }) {
  return (
    <>
      <rect width="1200" height="480" fill="#1c1714" />
      {[1, 0.82, 0.66, 0.52, 0.4].map((scale, index) => (
        <path
          key={scale}
          transform={`translate(600 480) scale(${scale})`}
          d="M-620 0V-300Q-620 -560 0 -560Q620 -560 620 -300V0Z"
          fill={['#2b241f', '#332a24', '#3b312a', '#433830', '#4b3f36'][index]}
          stroke="#5a4b40"
          strokeWidth="4"
        />
      ))}
      <Glow id={id} cx={600} cy={380} r={230} color="#ffcf7a" opacity={0.8} />
      <path d="M560 480V350Q560 320 600 320Q640 320 640 350V480Z" fill="#ffd98a" />
      <path d="M560 470H640" stroke="#ffeab8" strokeWidth="6" />
      <g stroke="#efe6d6" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.85">
        {[
          [190, 250],
          [300, 300],
          [880, 300],
          [990, 250],
        ].map(([x, y], index) => (
          <g key={x} className="sc-flicker" style={{ animationDelay: `${index * 0.8}s` }}>
            <path
              d={`M${x - 30} ${y}H${x + 30}M${x + 16} ${y - 14}L${x + 30} ${y}L${x + 16} ${y + 14}`}
              transform={x > 600 ? `rotate(180 ${x} ${y})` : undefined}
            />
          </g>
        ))}
      </g>
      <g fill="#cfc3b0" fontFamily="Georgia, serif" fontSize="20" opacity="0.7">
        <text x="180" y="290">
          A.
        </text>
        <text x="300" y="340">
          M.
        </text>
        <text x="880" y="340">
          E.
        </text>
        <text x="980" y="290">
          R.
        </text>
      </g>
      <Particles seed={81} count={14} color="#ffd98a" area={[450, 750, 260, 470]} />
    </>
  );
}

function River({ id }) {
  const { t } = useI18n();

  return (
    <>
      <Sky id={id} top="#141522" mid="#2a2840" bottom="#4b4466" />
      <Stars seed={91} count={40} height={180} />
      <Moon id={id} cx={300} cy={80} r={34} />
      <path d="M0 220Q300 200 600 220T1200 210V480H0Z" fill="#0d0c14" />
      <g fill="none" stroke="#3c3a5c" strokeWidth="2" opacity="0.9">
        {[250, 290, 330, 370, 410, 450].map((y) => (
          <path
            key={y}
            className="sc-flow"
            d={`M-40 ${y}Q150 ${y - 10} 300 ${y}T600 ${y}T900 ${y}T1240 ${y}`}
            strokeDasharray="30 22"
          />
        ))}
      </g>
      <g fill="#8f88b8" fontFamily="Georgia, serif" fontStyle="italic" fontSize="18" opacity="0.55">
        <text className="sc-flow-text" x="80" y="300">
          {t('once upon')}
        </text>
        <text className="sc-flow-text sc-delay-2" x="760" y="360">
          {t('and then she')}
        </text>
        <text className="sc-flow-text sc-delay-1" x="380" y="430">
          {t('the bell rang')}
        </text>
      </g>
      <g className="sc-bob">
        <g transform="translate(560 300)">
          <path d="M-90 0L90 0L60 32L-60 32Z" fill="#f4ecdc" stroke="#b9a98f" strokeWidth="3" />
          <path d="M-90 0L0 -12L90 0" fill="#e8dcc4" stroke="#b9a98f" strokeWidth="3" />
          <path d="M0 -12V-70" stroke="#6e5a44" strokeWidth="4" />
          <Lantern id={id} x={0} y={-60} scale={0.8} />
        </g>
      </g>
      <path d="M0 260H230V280H0Z" fill="#5a4636" />
      {[40, 110, 180].map((x) => (
        <path key={x} d={`M${x} 280V340`} stroke="#4a3a2d" strokeWidth="10" />
      ))}
      <Particles seed={92} count={12} color="#ffd98a" area={[480, 640, 180, 300]} />
    </>
  );
}

function MapRoom({ id }) {
  const random = seeded(101);

  return (
    <>
      <rect width="1200" height="480" fill="#3b2b24" />
      <g>
        {Array.from({ length: 14 }, (_, index) => {
          const x = 40 + (index % 7) * 165 + random() * 20;
          const y = 30 + Math.floor(index / 7) * 150 + random() * 20;
          const rotate = random() * 10 - 5;

          return (
            <g
              key={index}
              transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rotate.toFixed(1)})`}
            >
              <rect width="130" height="110" fill="#e9dcbc" stroke="#a88a5c" strokeWidth="2" />
              <path
                d={`M10 ${30 + random() * 40}Q65 ${random() * 110} 120 ${30 + random() * 60}`}
                fill="none"
                stroke="#7aa0b8"
                strokeWidth="3"
              />
              <path
                d={`M${20 + random() * 40} 100L${60 + random() * 50} 10`}
                stroke="#b07a4a"
                strokeWidth="2"
                strokeDasharray="5 4"
              />
              <circle
                cx={30 + random() * 70}
                cy={30 + random() * 50}
                r="10"
                fill="#7c9b6e"
                opacity="0.6"
              />
            </g>
          );
        })}
      </g>
      <Glow id={id} cx={820} cy={330} r={260} color="#ffd98a" opacity={0.55} />
      <path d="M0 380H1200V480H0Z" fill="#2a1e19" />
      <path d="M360 380H900L860 420H400Z" fill="#6b4a33" />
      <rect x="470" y="340" width="260" height="44" fill="#f6efdb" transform="rotate(-3 600 360)" />
      <path
        className="sc-draw"
        d="M500 365Q560 345 600 362T700 352"
        fill="none"
        stroke="#2f7a5f"
        strokeWidth="3"
        strokeLinecap="round"
        transform="rotate(-3 600 360)"
      />
      <path d="M735 330L700 372" stroke="#3a2a3f" strokeWidth="6" strokeLinecap="round" />
      <g transform="translate(820 380)">
        <path d="M0 0V-110" stroke="#4b3a2c" strokeWidth="6" />
        <path d="M-40 -100h80l-20 -40h-40z" fill="#c78c3c" />
        <circle className="sc-glow" cx="0" cy="-96" r="12" fill="#ffe7a8" />
      </g>
      <Particles seed={102} count={16} color="#fff1c9" area={[300, 1000, 120, 380]} />
    </>
  );
}

function Road({ id }) {
  return (
    <>
      <Sky id={id} top="#d9dbe6" mid="#eeeef3" bottom="#f9f7f2" />
      <Glow id={id} cx={600} cy={210} r={260} color="#ffffff" opacity={0.9} pulse={false} />
      <path d="M0 260Q300 240 600 255T1200 250V480H0Z" fill="#e6e3dc" />
      <path d="M520 480L590 255H610L680 480Z" fill="#ffffff" stroke="#d4cfc4" strokeWidth="2" />
      <path
        className="sc-flow"
        d="M600 470V265"
        stroke="#d4cfc4"
        strokeWidth="3"
        strokeDasharray="14 18"
      />
      <g fill="#bdb6a8">
        {[
          [430, 380, 1],
          [470, 320, 0.7],
          [760, 360, 0.9],
          [720, 300, 0.6],
        ].map(([x, y, s]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <path d="M-4 0V-60M4 0V-60" stroke="#a79f90" strokeWidth="5" />
            <path d="M-30 -45H30M-30 -25H30" stroke="#a79f90" strokeWidth="4" />
          </g>
        ))}
      </g>
      <g transform="translate(880 400)">
        <path
          d="M-26 0V-60Q-26 -80 0 -80Q26 -80 26 -60V0Z"
          fill="#cfc8ba"
          stroke="#a79f90"
          strokeWidth="3"
        />
      </g>
      <ellipse cx="350" cy="430" rx="60" ry="10" fill="#c9d2e3" />
      <circle cx="350" cy="430" r="6" fill="#f8edcd" />
      <g fill="#9a93a6" opacity="0.5">
        <path
          className="sc-drift"
          d="M200 120q10-8 20 0q10-8 20 0"
          fill="none"
          stroke="#9a93a6"
          strokeWidth="3"
        />
        <path
          className="sc-drift sc-delay-2"
          d="M960 90q8-6 16 0q8-6 16 0"
          fill="none"
          stroke="#9a93a6"
          strokeWidth="3"
        />
      </g>
      <PaperLetters seed={111} count={4} area={[100, 1100, 60, 220]} />
    </>
  );
}

function Dawn({ id }) {
  return (
    <>
      <Sky id={id} top="#8fb6d9" mid="#f2c7a5" bottom="#ffe3b0" />
      <Glow id={id} cx={600} cy={330} r={320} color="#fff2c4" opacity={0.9} pulse={false} />
      <circle cx="600" cy="330" r="80" fill="#ffd98a" />
      <g stroke="#ffe7a8" strokeWidth="4" opacity="0.6" className="sc-rays">
        {Array.from({ length: 12 }, (_, index) => (
          <path
            key={index}
            d="M0 -110V-170"
            transform={`translate(600 330) rotate(${index * 30})`}
          />
        ))}
      </g>
      <path d="M0 340Q300 290 600 330T1200 320V480H0Z" fill="#c98f7b" />
      <Houses y={420} color="#8a5c62" windows="#ffe7a8" seed={121} />
      <path d="M0 420H1200V480H0Z" fill="#6e4650" />
      <g fill="none" stroke="#5b3b44" strokeWidth="3" strokeLinecap="round">
        <path className="sc-drift" d="M300 150q12-10 24 0q12-10 24 0" />
        <path className="sc-drift sc-delay-1" d="M360 120q10-8 20 0q10-8 20 0" />
        <path className="sc-drift sc-delay-2" d="M860 170q12-10 24 0q12-10 24 0" />
      </g>
    </>
  );
}

function Station({ id }) {
  return (
    <>
      <Sky id={id} top="#0f1424" mid="#1e2742" bottom="#38375a" />
      <Stars seed={131} count={45} height={200} />
      <path d="M0 330H1200V480H0Z" fill="#232036" />
      <path d="M0 330H1200V350H0Z" fill="#4a4566" />
      <g stroke="#6b6688" strokeWidth="6">
        <path d="M0 410H1200M0 450H1200" />
      </g>
      <g stroke="#2e2a45" strokeWidth="10">
        {Array.from({ length: 13 }, (_, index) => (
          <path key={index} d={`M${index * 100} 400V460`} />
        ))}
      </g>
      <g transform="translate(330 330)">
        <path d="M-10 0V-200M10 0V-200" stroke="#3a3654" strokeWidth="6" />
        <Glow id={id} cx={0} cy={-210} r={90} color="#fff1c9" opacity={0.5} pulse={false} />
        <circle cx="0" cy="-210" r="48" fill="#f4ead2" stroke="#2b2740" strokeWidth="8" />
        <path d="M0 -210V-244" stroke="#2b2740" strokeWidth="5" strokeLinecap="round" />
        <path
          className="sc-spin"
          d="M0 -210L18 -192"
          stroke="#a03636"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="0" cy="-210" r="4" fill="#2b2740" />
      </g>
      <g transform="translate(560 300)">
        <rect x="0" y="0" width="160" height="22" rx="3" fill="#2b2740" />
        <path d="M20 22V30M140 22V30" stroke="#2b2740" strokeWidth="6" />
      </g>
      <g transform="translate(610 288)">
        <rect x="-10" y="0" width="34" height="14" rx="2" fill="#f2d48a" transform="rotate(-8)" />
      </g>
      <g className="sc-train">
        <g transform="translate(1250 300)">
          <rect x="0" y="0" width="420" height="90" rx="14" fill="#3b4a6e" />
          {[30, 120, 210, 300].map((x) => (
            <rect key={x} x={x} y="18" width="60" height="34" rx="4" fill="#ffe2a3" opacity="0.9" />
          ))}
          <Glow id={id} cx={-10} cy={50} r={80} color="#fff5d6" opacity={0.8} pulse={false} />
        </g>
      </g>
      <g fill="#f2d48a" fontFamily="Georgia, serif" fontSize="28">
        <rect x="880" y="120" width="220" height="70" rx="6" fill="#141128" />
        <text x="900" y="166" className="sc-flicker">
          03:17 ✦ ???
        </text>
      </g>
    </>
  );
}

function Lighthouse({ id }) {
  return (
    <>
      <Sky id={id} top="#14213a" mid="#2d4a6b" bottom="#6e8fa8" />
      <Stars seed={141} count={40} height={200} />
      <g className="sc-beam" style={{ transformOrigin: '820px 150px' }}>
        <path d="M820 150L1300 60L1300 250Z" fill="#fff3c4" opacity="0.25" />
      </g>
      <path d="M0 330Q300 315 600 330T1200 320V480H0Z" fill="#1d3550" />
      <g fill="none" stroke="#4f7393" strokeWidth="2">
        {[350, 380, 410, 440].map((y) => (
          <path
            key={y}
            className="sc-flow"
            d={`M-40 ${y}Q150 ${y - 8} 300 ${y}T600 ${y}T900 ${y}T1240 ${y}`}
            strokeDasharray="40 30"
          />
        ))}
      </g>
      <path d="M700 340H900V360H700Z" fill="#3b2f2a" />
      <path d="M200 360H700V376H200Z" fill="#4a3a2d" />
      {[260, 380, 500, 620].map((x) => (
        <path key={x} d={`M${x} 376V440`} stroke="#3b2f2a" strokeWidth="9" />
      ))}
      <g transform="translate(820 340)">
        <path d="M-50 0L-34 -170H34L50 0Z" fill="#f2ede3" />
        <path d="M-46 -40H46M-41 -90H41M-37 -135H37" stroke="#a03636" strokeWidth="16" />
        <rect x="-40" y="-205" width="80" height="35" rx="4" fill="#2b2740" />
        <Glow id={id} cx={0} cy={-190} r={70} color="#fff3c4" opacity={0.9} />
        <rect x="-26" y="-200" width="52" height="24" rx="3" fill="#ffe7a8" className="sc-glow" />
        <path d="M-48 -205L0 -240L48 -205Z" fill="#2b2740" />
        <path d="M-12 0V-36Q-12 -48 0 -48Q12 -48 12 -36V0Z" fill="#69456f" />
      </g>
      <g fill="none" stroke="#e7eef5" strokeWidth="3" strokeLinecap="round">
        <path className="sc-drift" d="M300 140q12-10 24 0q12-10 24 0" />
        <path className="sc-drift sc-delay-1" d="M380 110q10-8 20 0q10-8 20 0" />
      </g>
    </>
  );
}

function Book({ id }) {
  const { t } = useI18n();

  return (
    <>
      <rect width="1200" height="480" fill="#f4efe4" />
      <g opacity="0.9">
        {[0.95, 0.78, 0.62, 0.48, 0.36].map((scale, index) => (
          <rect
            key={scale}
            x={600 - 600 * scale}
            y={240 - 240 * scale}
            width={1200 * scale}
            height={480 * scale}
            fill="none"
            stroke="#d9cfbd"
            strokeWidth={4 - index * 0.5}
          />
        ))}
      </g>
      <g fill="#b3a68e" fontFamily="Georgia, serif" fontSize="15" opacity="0.6">
        {Array.from({ length: 14 }, (_, index) => (
          <text key={index} x={index % 2 ? 60 : 900} y={40 + index * 32}>
            {
              [
                'the bell',
                'a girl at a crossroads',
                'a lantern',
                'keep reading',
                'turn the page',
                'somewhere outside',
                'the ink settles',
              ].map(t)[index % 7]
            }
          </text>
        ))}
      </g>
      <Glow id={id} cx={600} cy={240} r={200} color="#ffffff" opacity={1} pulse={false} />
      <path
        d="M560 300V200Q560 180 600 180Q640 180 640 200V300Z"
        fill="#ffffff"
        stroke="#d9cfbd"
        strokeWidth="3"
      />
      <g className="sc-page" style={{ transformOrigin: '600px 380px' }}>
        <path
          d="M600 380Q700 350 820 372V430Q700 410 600 440Z"
          fill="#fffdf8"
          stroke="#cbbfa8"
          strokeWidth="2"
        />
      </g>
      <path
        d="M600 380Q500 350 380 372V430Q500 410 600 440Z"
        fill="#fffdf8"
        stroke="#cbbfa8"
        strokeWidth="2"
      />
      <PaperLetters
        seed={151}
        count={6}
        color="#ffffff"
        stroke="#cbbfa8"
        area={[150, 1050, 80, 300]}
      />
    </>
  );
}

function Space({ id }) {
  return (
    <>
      <Sky id={id} top="#05060f" mid="#141634" bottom="#2a2050" />
      <Stars seed={161} count={90} height={480} />
      <circle cx="930" cy="150" r="90" fill="#cfcbe0" />
      <circle cx="900" cy="130" r="16" fill="#b5b0cc" />
      <circle cx="960" cy="190" r="10" fill="#b5b0cc" />
      <g fill="none" stroke="#8fd3ff" strokeWidth="3" opacity="0.8">
        <path className="sc-ripple" d="M760 220a60 60 0 0 1 0 -80" transform="translate(-60 0)" />
        <path
          className="sc-ripple sc-delay-1"
          d="M760 220a60 60 0 0 1 0 -80"
          transform="translate(-60 0)"
        />
      </g>
      <path d="M0 400Q300 360 600 390T1200 380V480H0Z" fill="#191530" />
      <g transform="translate(300 390)">
        <path d="M-70 0Q-70 -90 0 -90Q70 -90 70 0Z" fill="#d9d6e8" />
        <path d="M-6 -90L40 -150" stroke="#d9d6e8" strokeWidth="6" />
        <path d="M20 -170Q60 -140 50 -110" fill="none" stroke="#d9d6e8" strokeWidth="6" />
        <circle className="sc-glow" cx="44" cy="-150" r="6" fill="#8fd3ff" />
      </g>
    </>
  );
}

// The Echo-Eater: a faceless figure with only a mouth, watched over by eyes that blink.
function Hollow({ id }) {
  const random = seeded(207);

  return (
    <>
      <Sky id={id} top="#050308" mid="#150b1c" bottom="#2c0f1c" />
      <Glow id={id} cx={600} cy={230} r={300} color="#8c2438" opacity={0.5} />
      {Array.from({ length: 22 }, (_, index) => {
        const side = index % 2 ? 1 : -1;
        const x = 600 + side * (190 + random() * 390);
        const y = 40 + random() * 340;
        const size = 5 + random() * 9;

        return (
          <g key={index} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <g className="sc-blink" style={{ animationDelay: `${(-random() * 7).toFixed(2)}s` }}>
              <ellipse rx={size} ry={size * 0.55} fill="#f1dfb8" />
              <ellipse rx={size * 0.2} ry={size * 0.5} fill="#12060c" />
            </g>
          </g>
        );
      })}
      <path
        d="M470 480Q500 330 552 292Q520 236 536 160Q552 84 600 80Q648 84 664 160Q680 236 648 292Q700 330 730 480Z"
        fill="#07040a"
      />
      <path d="M520 350Q430 390 408 480H440Q462 410 540 380Z" fill="#07040a" />
      <path d="M680 350Q770 390 792 480H760Q738 410 660 380Z" fill="#07040a" />
      <path
        d="M552 160Q556 104 600 100Q644 104 648 160Q654 250 600 280Q546 250 552 160Z"
        fill="#cfc3b6"
      />
      <g className="sc-glow">
        <path d="M568 212Q600 194 632 212Q626 258 600 262Q574 258 568 212Z" fill="#1a0309" />
        <path
          d="M574 214L580 226L587 210L594 225L600 208L607 225L614 210L621 226L627 214"
          fill="none"
          stroke="#f3e8d8"
          strokeWidth="3"
        />
      </g>
      <path d="M0 440Q300 410 600 436T1200 426V480H0Z" fill="#050308" />
    </>
  );
}

function Corridor({ id }) {
  return (
    <>
      <Sky id={id} top="#0b1118" mid="#1a2732" bottom="#0a0e14" />
      {[0, 1, 2, 3].map((step) => {
        const inset = 90 + step * 105;
        const top = 10 + step * 45;
        return (
          <path
            key={step}
            d={`M${inset} ${470 - step * 45}V${top + 50}L${inset + 60} ${top}H${1140 - inset}L${1200 - inset} ${top + 50}V${470 - step * 45}`}
            fill="none"
            stroke="#3b5061"
            strokeWidth={16 - step * 3}
          />
        );
      })}
      <path d="M0 480L480 300H720L1200 480Z" fill="#101a22" />
      <Glow id={id} cx={600} cy={90} r={190} color="#a9d8ff" opacity={0.5} />
      <circle cx="600" cy="238" r="62" fill="#5a1713" stroke="#c49b2f" strokeWidth="7" />
      <circle cx="600" cy="238" r="20" fill="none" stroke="#a88" strokeWidth="5" />
      <Glow id={id} cx={600} cy={160} r={60} color="#ff4433" opacity={0.7} />
    </>
  );
}

function Sleepers({ id }) {
  return (
    <>
      <Sky id={id} top="#04101a" mid="#0a2838" bottom="#0d3a4a" />
      {[0, 1, 2, 3, 4].map((row) => {
        const y = 230 + row * row * 12 + row * 10;
        const size = 0.35 + row * 0.22;
        return [-1, 1].map((side) => (
          <g
            key={`${row}-${side}`}
            transform={`translate(${600 + side * (90 + row * 95)} ${y}) scale(${size})`}
          >
            <rect x="-95" y="0" width="190" height="62" rx="12" fill="#1c2c35" />
            <ellipse cx="0" cy="2" rx="85" ry="38" fill="#8fd6dc" opacity="0.75" />
            <Glow id={`${id}-${row}-${side}`} cx={0} cy={0} r={120} color="#6fd0e0" opacity={0.4} />
          </g>
        ));
      })}
      <path d="M585 230L520 480H680L615 230Z" fill="#050c12" opacity="0.7" />
    </>
  );
}

function Alongside({ id }) {
  return (
    <>
      <Sky id={id} top="#04040a" mid="#0c0d1c" bottom="#171527" />
      <Stars seed={83} count={130} height={420} />
      <path d="M0 400Q600 310 1200 400V480H0Z" fill="#232a35" />
      <path d="M430 190Q600 350 800 340" fill="none" stroke="#d0a02c" strokeWidth="3" />
      <g className="sc-bob">
        <rect x="250" y="130" width="220" height="82" rx="41" fill="#c78a1a" />
        <path d="M270 134L250 88H300L320 131Z" fill="#8d8f96" />
        <rect x="372" y="146" width="42" height="50" rx="6" fill="#ffd9a0" />
        <Glow id={id} cx={393} cy={171} r={80} color="#ffb45a" opacity={0.7} />
      </g>
      <rect
        x="820"
        y="250"
        width="110"
        height="120"
        rx="14"
        fill="#39424f"
        stroke="#c49b2f"
        strokeWidth="6"
      />
      <Glow id={id} cx={875} cy={244} r={46} color="#ff3a2d" opacity={0.8} />
      <circle cx="800" cy="318" r="17" fill="#eceae4" />
      <path d="M784 334H816L822 372H780Z" fill="#dcdad4" />
    </>
  );
}

function Garden({ id }) {
  const random = seeded(17);
  return (
    <>
      <Sky id={id} top="#13201a" mid="#26392c" bottom="#101a14" />
      <Glow id={id} cx={600} cy={30} r={330} color="#ffe6b0" opacity={0.55} />
      {[190, 300, 410].map((y) =>
        [0, 860].map((x) => (
          <g key={`${x}-${y}`}>
            <rect x={x} y={y} width="340" height="12" fill="#47524c" />
            {Array.from({ length: 12 }, (_, index) => (
              <path
                key={index}
                className="sc-breathe"
                d={`M${x + 14 + index * 28} ${y}q${random() * 30 - 15} ${-20 - random() * 46} ${random() * 44 - 22} ${-30 - random() * 40}`}
                fill="none"
                stroke={index % 2 ? '#5c8a35' : '#3e6b2b'}
                strokeWidth="9"
                strokeLinecap="round"
              />
            ))}
          </g>
        )),
      )}
      <path d="M598 380V210" stroke="#5a3d22" strokeWidth="7" />
      {Array.from({ length: 14 }, (_, index) => (
        <ellipse
          key={index}
          cx={598 + (index % 2 ? 26 : -26)}
          cy={364 - index * 12}
          rx="28"
          ry="9"
          transform={`rotate(${index % 2 ? -32 : 32} ${598 + (index % 2 ? 26 : -26)} ${364 - index * 12})`}
          fill="#4f8a34"
        />
      ))}
      <path d="M545 376H651L642 446H554Z" fill="#8a9698" />
    </>
  );
}

function Courtyard({ id }) {
  return (
    <>
      <Sky id={id} top="#161a28" mid="#2a2a36" bottom="#17171f" />
      <path d="M0 0H300V480H0Z" fill="#2d2925" />
      <path d="M900 0H1200V480H900Z" fill="#2a2623" />
      <rect x="300" width="600" height="440" fill="#3a342d" />
      {[0, 1, 2].map((row) =>
        [0, 1, 2, 3, 4].map((column) => {
          const lit = (row === 1 && column === 2) || (row * 5 + column) % 7 === 3;
          return (
            <rect
              key={`${row}-${column}`}
              className={row === 1 && column === 2 ? 'sc-blink' : undefined}
              x={345 + column * 112}
              y={40 + row * 135}
              width="62"
              height="92"
              fill={lit ? '#ffd48a' : '#12151f'}
              stroke="#1d1a18"
              strokeWidth="6"
            />
          );
        }),
      )}
      <Glow id={id} cx={600} cy={220} r={150} color="#ffc46a" opacity={0.6} />
      <path d="M300 330Q600 352 900 330" fill="none" stroke="#9a948a" strokeWidth="2" />
      {[380, 470, 560, 650, 740].map((x, index) => (
        <rect
          key={x}
          x={x}
          y="341"
          width="52"
          height="70"
          fill={index % 2 ? '#3c5583' : '#b9b7b2'}
          className="sc-sway"
        />
      ))}
    </>
  );
}

function OldRoom({ id }) {
  return (
    <>
      <Sky id={id} top="#2b2115" mid="#4a3820" bottom="#241708" />
      <rect y="390" width="1200" height="90" fill="#3b2110" />
      <rect
        x="480"
        y="70"
        width="230"
        height="250"
        fill="#101728"
        stroke="#8a7454"
        strokeWidth="14"
      />
      <path d="M595 70V320M480 180H710" stroke="#8a7454" strokeWidth="8" />
      <path d="M430 50H476V350H420Z M714 50H760L772 350H714Z" fill="#a08a62" />
      <Glow id={id} cx={330} cy={230} r={260} color="#ffc061" opacity={0.7} />
      <path d="M290 250H370L352 190H308Z" fill="#ffe2a8" />
      <path d="M326 250H334V320H326ZM260 320H400V332H260ZM322 332H338V420H322Z" fill="#5b3216" />
      <path
        d="M800 200Q800 170 840 170H930Q965 170 965 205V330H1000Q1020 330 1020 350V420H790V350Q790 330 800 330Z"
        fill="#34502f"
      />
      <rect x="60" y="330" width="140" height="100" fill="#8a5d33" />
      <rect x="85" y="260" width="110" height="70" fill="#9b6c3e" />
    </>
  );
}

function Stairwell({ id }) {
  return (
    <>
      <Sky id={id} top="#1b1b22" mid="#38352f" bottom="#141216" />
      {[0, 1, 2, 3, 4].map((turn) => {
        const size = 420 - turn * 82;
        return (
          <g key={turn} transform={`translate(600 240) rotate(${turn * 7 + 12})`}>
            <rect
              x={-size}
              y={-size * 0.62}
              width={size * 2}
              height={size * 1.24}
              fill={turn % 2 ? '#2a2622' : '#3d3730'}
              stroke="#6b3719"
              strokeWidth={11 - turn * 2}
            />
          </g>
        );
      })}
      <Glow id={id} cx={600} cy={240} r={170} color="#bcd4ff" opacity={0.7} />
      <rect x="565" y="215" width="70" height="50" fill="#dce8ff" transform="rotate(45 600 240)" />
    </>
  );
}

const ART = {
  village: Village,
  forest: Forest,
  wolf: Wolf,
  tower: Tower,
  rooftops: Rooftops,
  shattered: Shattered,
  well: Well,
  tunnel: Tunnel,
  river: River,
  maproom: MapRoom,
  road: Road,
  dawn: Dawn,
  station: Station,
  lighthouse: Lighthouse,
  book: Book,
  space: Space,
  hollow: Hollow,
  corridor: Corridor,
  sleepers: Sleepers,
  alongside: Alongside,
  garden: Garden,
  courtyard: Courtyard,
  oldroom: OldRoom,
  stairwell: Stairwell,
  // Drawn only as cinematic scenes; without a graphics card the nearest picture stands in.
  cabin: Corridor,
  marks: Corridor,
  logbook: Book,
  hullknock: Corridor,
  monitors: Corridor,
  suits: Sleepers,
  radio: MapRoom,
  bedroom: OldRoom,
  vitals: Space,
  drawing: MapRoom,
  harbour: Lighthouse,
  outerdoor: Corridor,
  hullwalk: Alongside,
  rope: Alongside,
  visor: Alongside,
  flashes: Courtyard,
  facade: Courtyard,
  parcels: Stairwell,
  doorbells: Stairwell,
  keys: Stairwell,
  keyhole: Stairwell,
  letter: Book,
  sewing: OldRoom,
  table: OldRoom,
  floor: OldRoom,
  shadows: OldRoom,
  gramophone: OldRoom,
  livinglight: Lighthouse,
  visitor: Lighthouse,
  tube: MapRoom,
  channel: Lighthouse,
  chain: Well,
  store: Tunnel,
  stones: Road,
  paperboats: River,
  coats: Tunnel,
  chart: MapRoom,
  bigclock: Tower,
  carriage: Station,
  bridge: River,
  coupling: Station,
  engine: Station,
  levers: Station,
  jars: Tower,
  choir: Well,
  echo: Rooftops,
  frames: Tunnel,
};

export function SceneArt({ scene, id }) {
  const Art = ART[scene] || Book;

  return <Art id={id} />;
}
