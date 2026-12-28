/** Altura's two-stroke mark and central spark. */
export function Emblem() {
  return (
    <svg viewBox="0 0 230 200" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="leg-p" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#ef28fb" />
          <stop offset="1" stopColor="#fd93c4" />
        </linearGradient>
        <linearGradient id="leg-b" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#01f9ff" />
          <stop offset="1" stopColor="#01a4ff" />
        </linearGradient>
      </defs>
      <g strokeWidth="40.6" strokeLinecap="round">
        <path d="M21 179L115 21" stroke="url(#leg-p)" />
        <path d="M115 21L209 179" stroke="url(#leg-b)" />
      </g>
      <path
        d="M110 122Q115 112 120 122L125 138L141 143Q151 148 141 153L125 158L120 174Q115 184 110 174L105 158L89 153Q79 148 89 143L105 138Z"
        fill="#fff"
      />
    </svg>
  );
}

/** Two hand-lettered lines. Slice all three colour plates together to keep the counters open. */
export function Logotype() {
  return (
    <svg className="wordmark" viewBox="0 0 550 183" fill="none" aria-hidden="true">
      <defs>
        <g id="planet-word" fillRule="evenodd">
          <g transform="translate(46 10) skewX(-7)">
            <path d="M-9 0H55Q78 0 78 23T55 46H20V60L0 75V31H52Q58 31 58 23T51 15H6Z" />
            <path d="M84 0H104V51H143L130 66H84Z" />
            <path d="M138 66L195 0H221V66H201V51H173L185 37H201V17L159 66Z" />
            <path d="M230 66V0H249L288 41V0H308V66H289L250 25V66Z" />
            <path d="M317 0H391L380 15H317ZM317 25H379L370 40H337V51H390L380 66H317Z" />
            <path d="M398 0H475L463 16H441V59L420 75V16H386Z" />
          </g>
          <g transform="translate(42 90) skewX(-7)">
            <path d="M-10 82L52 0H78V66H58V51H31L42 37H58V16L21 66Z" />
            <path d="M87 0H108V51H139V66H87Z" />
            <path d="M125 0H200L188 16H167V66H146V16H114Z" />
            <path d="M203 0H224V41Q224 51 235 51H250Q261 51 261 41V0H281V43Q281 66 253 66H230Q203 66 203 43Z" />
            <path d="M290 0H345Q368 0 368 22Q368 38 352 43L375 66H347L315 31H341Q347 31 347 23T340 15H290ZM290 24H310V60L290 76Z" />
            <path d="M377 66L434 0H460V66H440V51H412L424 37H440V16L398 66Z" />
          </g>
        </g>
        <g id="screen-print">
          <use href="#planet-word" x="-4" y="-1" fill="#01f9ff" />
          <use href="#planet-word" x="4.5" y="1.6" fill="#f900cc" />
          <use href="#planet-word" fill="#fff" />
        </g>
        <clipPath id="kept-lines">
          <path d="M0 0h550v20H0zM0 23h550v24H0zM0 52h550v17H0zM0 70h550v29H0zM0 101h550v21H0zM0 126h550v18H0zM0 146h550v37H0z" />
        </clipPath>
        <clipPath id="scan-a">
          <path d="M0 20h540v3H0zM0 69h540v1H0zM0 122h540v4H0z" />
        </clipPath>
        <clipPath id="scan-b">
          <path d="M10 47h530v5H10zM15 99h530v2H15zM15 144h530v2H15z" />
        </clipPath>
      </defs>
      <use href="#screen-print" clipPath="url(#kept-lines)" />
      <g className="slice-a">
        <use href="#screen-print" clipPath="url(#scan-a)" transform="translate(5)" />
      </g>
      <g className="slice-b">
        <use href="#screen-print" clipPath="url(#scan-b)" transform="translate(-6)" />
      </g>
      <g fill="#01f9ff">
        <path d="M5 46h53v3H5zM19 59h21v4H19zM72 31h12v2H72zM1 135h27v4H1zM34 121h50v3H34zM177 6h38v2H177zM182 151h18v2H182zM322 95h21v4H322zM500 30h14v3H500zM482 128h32v2H482z" />
      </g>
      <path
        fill="#ff0cc9"
        d="M101 56h31v3H101zM4 119h14v4H4zM95 92h27v2H95zM266 19h29v3H266zM402 79h20v3H402zM462 44h45v5H462zM507 36h28v3H507zM484 105h21v4H484zM492 143h39v4H492zM537 143h7v4H537z"
      />
      <path
        fill="#fff"
        d="M25 46h13v3H25zM65 53h11v2H65zM240 44h33v4H240zM27 138h24v2H27zM437 146h18v3H437zM511 131h13v2H511z"
      />
    </svg>
  );
}
