const mint = "#72e3cc",
  purple = "#b3a0ff",
  orange = "#ffbc7e",
  blue = "#74c8ff",
  ink = "#0a1823";
const color: Record<string, string> = {
  A: mint,
  C: blue,
  T: orange,
  G: purple,
};
const pair: Record<string, string> = { A: "T", T: "A", C: "G", G: "C" };
function Tag({
  x,
  y,
  text,
  fill = "#bdd1df",
}: {
  x: number;
  y: number;
  text: string;
  fill?: string;
}) {
  return (
    <text
      x={x}
      y={y}
      fill={fill}
      textAnchor="middle"
      fontSize={15}
      fontWeight="500"
    >
      {text}
    </text>
  );
}
function Chain({
  x,
  y,
  width,
  fill = mint,
}: {
  x: number;
  y: number;
  width: number;
  fill?: string;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y - 3}
        width={width}
        height={6}
        rx="3"
        fill={fill}
        opacity=".65"
      />
      {Array.from({ length: Math.floor(width / 15) }, (_, i) => (
        <circle key={i} cx={x + 7 + i * 15} cy={y} r="5" fill={fill} />
      ))}
    </g>
  );
}
function Arrow({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x} ${y}h50m-9 -8 9 8 -9 8`}
      stroke="#82a4bb"
      strokeWidth="2"
      fill="none"
    />
  );
}
function Base({
  x,
  y,
  b,
  mark = false,
}: {
  x: number;
  y: number;
  b: string;
  mark?: boolean;
}) {
  return (
    <g>
      <rect
        x={x - 20}
        y={y - 19}
        width="40"
        height="38"
        fill={color[b]}
        rx="9"
      />
      <text
        x={x}
        y={y + 6}
        fill={ink}
        fontSize="19"
        textAnchor="middle"
        fontWeight="700"
      >
        {b}
      </text>
      {mark && (
        <g>
          <path d={`M${x} ${y - 19}v-19`} stroke={orange} strokeWidth="3" />
          <circle cx={x} cy={y - 50} r="20" fill={orange} />
          <text
            x={x}
            y={y - 45}
            fontSize="14"
            textAnchor="middle"
            fontWeight="bold"
            fill={ink}
          >
            CH₃
          </text>
        </g>
      )}
    </g>
  );
}
function DNA({ step }: { step: number }) {
  return (
    <g>
      <rect
        x="253"
        y="84"
        width="114"
        height="150"
        fill={mint}
        opacity=".055"
        rx="13"
      />
      <rect
        x="253"
        y="84"
        width="114"
        height="150"
        fill="none"
        stroke={mint}
        strokeDasharray="4 5"
        rx="13"
      />
      <Tag
        x={418}
        y={53}
        text={step ? "Methyl group" : "Unmarked C"}
        fill={step ? orange : blue}
      />
      <path d="M355 48H308L282 70" stroke={step ? orange : blue} fill="none" />
      {["5′", "3′"].map((t, i) => (
        <g key={t}>
          <Tag x={31} y={115 + i * 98} text={t} />
          <Tag x={590} y={115 + i * 98} text={i ? "5′" : "3′"} />
        </g>
      ))}
      {"ATGACGTAGC".split("").map((b, i) => {
        const x = 76 + i * 52;
        return (
          <g key={i}>
            <path
              d={`M${x - 25} 110h50 M${x - 25} 208h50`}
              stroke="#688595"
              strokeWidth="4"
            />
            <path
              d={`M${x} 130v58`}
              stroke="#86a4b4"
              strokeDasharray="4 5"
              strokeWidth="2"
            />
            <Base x={x} y={110} b={b} mark={i === 4 && step > 0} />
            <Base x={x} y={208} b={pair[b]} />
          </g>
        );
      })}
      <Tag x={310} y={260} text="CpG on the upper strand" fill={mint} />
      {step === 2 && (
        <Tag
          x={310}
          y={289}
          text="Promoter and gene body contexts can differ"
          fill={orange}
        />
      )}
    </g>
  );
}
function Demethylation({ step }: { step: number }) {
  if (!step)
    return (
      <g>
        <Tag x={115} y={83} text="Original DNA" />
        {[132, 166].map((y) => (
          <g key={y}>
            <Chain x={32} y={y} width={165} />
            <circle cx={115} cy={y} r="10" fill={orange} />
          </g>
        ))}
        <path
          d="M213 149H254L320 76H358M254 149L320 226H358"
          stroke="#8faac0"
          strokeWidth="2"
          fill="none"
        />
        {[60, 94, 210, 244].map((y, i) => (
          <g key={y}>
            <Chain
              x={369}
              y={y}
              width={210}
              fill={i === 0 || i === 3 ? mint : purple}
            />
            {(i === 0 || i === 3) && (
              <circle cx={460} cy={y} r="10" fill={orange} />
            )}
          </g>
        ))}
        <Tag x={476} y={134} text="New strand · unmarked" fill={purple} />
        <Tag x={472} y={188} text="New strand · unmarked" fill={purple} />
        <Tag x={310} y={289} text="Illustration of incomplete maintenance" />
      </g>
    );
  const labels = step === 1 ? ["5mC", "5hmC"] : ["5fC / 5caC", "C"];
  return (
    <g>
      {labels.map((t, i) => (
        <g key={t}>
          <circle
            cx={137 + i * 345}
            cy={145}
            r={76}
            fill="#192f42"
            stroke={i ? mint : orange}
            strokeWidth={2}
          />
          <text
            x={137 + i * 345}
            y="153"
            textAnchor="middle"
            fontSize="23"
            fontWeight="600"
            fill={i ? mint : orange}
          >
            {t}
          </text>
        </g>
      ))}
      <Arrow x={285} y={145} />
      <Tag x={310} y={111} text={step === 1 ? "TET" : "TDG + repair"} />
      <Tag
        x={310}
        y={266}
        text={
          step === 1
            ? "An oxidized base can persist"
            : "One route back to cytosine"
        }
      />
    </g>
  );
}
function RNA({ step }: { step: number }) {
  if (step === 0)
    return (
      <g>
        <Tag x={310} y={42} text="DNA template" fill={mint} />
        <Chain x={41} y={83} width={540} />
        <ellipse
          cx="343"
          cy="116"
          rx="80"
          ry="56"
          fill="#7568a5"
          stroke={purple}
          strokeWidth="2"
        />
        <Tag x={343} y={121} text="RNA polymerase" fill="white" />
        <path
          d="M328 155C288 242 110 150 57 229"
          stroke={orange}
          strokeWidth="8"
          fill="none"
          strokeDasharray="10 4"
        />
        <Tag x={180} y={264} text="Growing RNA" fill={orange} />
      </g>
    );
  if (step === 1)
    return (
      <g>
        <Tag x={310} y={39} text="Precursor RNA" />
        {[64, 259, 454].map((x, i) => (
          <g key={x}>
            <rect
              x={x}
              y={72}
              width="100"
              height="34"
              rx="6"
              fill={[mint, blue, purple][i]}
            />
            {i < 2 && (
              <path
                d={`M${x + 100} 89h95`}
                stroke="#8b9daa"
                strokeDasharray="6 3"
                strokeWidth="5"
              />
            )}
            <path
              d={`M${x + 50} 116L${209 + i * 101} 196`}
              stroke="#658699"
              strokeWidth="2"
              fill="none"
            />
          </g>
        ))}
        {[mint, blue, purple].map((c, i) => (
          <rect
            key={c}
            x={159 + i * 101}
            y={205}
            width="99"
            height="34"
            rx="6"
            fill={c}
          />
        ))}
        <Tag
          x={310}
          y={277}
          text="Joined exons · mature messenger RNA"
          fill={mint}
        />
      </g>
    );
  return (
    <g>
      <ellipse cx={309} cy={164} rx={96} ry={60} fill="#786da9" />
      <ellipse cx={309} cy={209} rx={80} ry={34} fill={purple} />
      <Chain x={44} y={193} width={535} fill={orange} />
      {Array.from({ length: 13 }, (_, i) => (
        <circle
          key={i}
          cx={308 + i * 15}
          cy={119 - i * 6 + Math.sin(i * 0.8) * 19}
          r={9}
          fill={[mint, blue, orange][i % 3]}
          stroke={ink}
        />
      ))}
      <Tag x={137} y={224} text="mRNA" fill={orange} />
      <Tag x={310} y={164} text="Ribosome" fill="white" />
      <Tag x={440} y={28} text="Protein chain" fill={mint} />
    </g>
  );
}
function Virus({ step }: { step: number }) {
  if (!step)
    return (
      <g>
        {[0, 1].map((i) => (
          <g key={i} transform={`translate(${160 + i * 300},135)`}>
            <circle
              r="91"
              fill="#152e41"
              stroke={i ? orange : mint}
              strokeWidth="4"
            />
            {Array.from({ length: 20 }, (_, n) => (
              <circle
                key={n}
                cx={91 * Math.cos((n * Math.PI) / 10)}
                cy={91 * Math.sin((n * Math.PI) / 10)}
                r="6"
                fill={i ? orange : mint}
              />
            ))}
            <path
              d="M-60 18Q-44 -65 -21 -12T18 -11T60 17"
              fill="none"
              strokeWidth="5"
              stroke={i ? orange : mint}
            />
            {!i && (
              <path
                d="M-60 32Q-44 -51 -21 2T18 3T60 31"
                fill="none"
                stroke={mint}
                strokeWidth="5"
              />
            )}
            <Tag x={0} y={129} text={i ? "RNA genome" : "DNA genome"} />
          </g>
        ))}
      </g>
    );
  if (step === 1)
    return (
      <g>
        <Tag x={310} y={46} text="Human chromosome · schematic" />
        <Chain x={45} y={99} width={525} />
        <Chain x={45} y={129} width={525} />
        <rect
          x="215"
          y="78"
          width="190"
          height="73"
          fill="#302d50"
          stroke={purple}
          rx="12"
        />
        <Tag x={310} y={120} text="Inherited sequence" fill={purple} />
        <path
          d="M310 159v46m-8 -9 8 9 8 -9"
          stroke={mint}
          strokeWidth="2"
          fill="none"
        />
        <Tag
          x={310}
          y={245}
          text="Human gene product · syncytin-1"
          fill={mint}
        />
      </g>
    );
  return (
    <g>
      <Tag x={310} y={42} text="Human placenta · observations" />
      {["DNA methylation", "Messenger RNA", "Protein"].map((s, i) => (
        <g key={s}>
          <rect
            x="62"
            y={67 + i * 70}
            width="495"
            height="53"
            rx="9"
            fill="#1c3344"
          />
          <Tag x={187} y={99 + i * 70} text={s} />
          <Tag
            x={436}
            y={99 + i * 70}
            text={i ? "Lower" : "Altered"}
            fill={i ? mint : orange}
          />
        </g>
      ))}
      <Tag x={310} y={289} text="Preeclampsia group compared with controls" />
    </g>
  );
}
export function Figure({
  topic,
  step,
  title,
}: {
  topic: string;
  step: number;
  title: string;
}) {
  return (
    <svg viewBox="0 0 620 305" role="img" aria-label={title}>
      {topic === "methylation" ? (
        <DNA step={step} />
      ) : topic === "demethylation" ? (
        <Demethylation step={step} />
      ) : topic === "rna" ? (
        <RNA step={step} />
      ) : (
        <Virus step={step} />
      )}
    </svg>
  );
}
