"use strict";const DompetUI=(()=>{const o={midnight:["Midnight Blue","0B132B 1C2541 3A506B 5BC0DE F4D6B0 D97706","0b132b 1c2541 253251 3a506b f5f9ff bccbe1 5bc0de 0b132b 8adff6 294666 142039 5bc0de f4d6b0 d97706"],graphite:["Graphite Lime","C9D0D6 6F7780 C7FF2E 0A0A0A F7F7F1","f0f1ea fffffa e8ebe6 c9d0d6 0a0a0a 505862 0a0a0a c7ff2e 24320e 343a3f 0a0a0a c7ff2e f7f7f1 6f7780"],amber:["Navy Amber","FFFFFF E5E5E5 FCA311 14213D 000000","f5f5f4 ffffff f0f1f3 dcdfe4 14213d 515d70 14213d ffffff 714000 20345f 10192e fca311 ffffff fca311"],royal:["Royal Lime","0B0F14 0B1A5C 2F5BFF D4F53C FFFFFF","dff1ff ffffff eaf5ff c2def5 091a3a 384e71 0056ce ffffff 0044ac 005bd9 002776 d6fc33 ffffff 277aff"],jade:["Jade Mint","0B1D17 0F3D36 0F6B5B 1CA88A 7FE0C7 CFF5EA","edf7f3 ffffff e0f4ed bfdfd4 0b1d17 40615b 0f6b5b ffffff 0c6152 0f6b5b 0f3d36 7fe0c7 cff5ea 1ca88a"],plum:["Plum Mist","0C0C14 44142C 642444 E4E4EC FFFFFF","f6eff3 ffffff f1e6ed e3d4de 210f1c 68515f 642444 ffffff 642444 722748 331020 e4e4ec ffffff b86b91"],lagoon:["Deep Lagoon","0A0F14 0F3D3E 2E6F73 7FB3B8 EADCC8 C6601F","0a0f14 102628 163638 295457 fbf7ed b4cfce eadcc8 0a0f14 90d5d7 195758 0f3d3e eadcc8 7fb3b8 c6601f"]},c="paper surface soft line ink muted action on-action accent start end pop detail warm".split(" ");function d(e,t){var r;const a=document.documentElement;if(a.dataset.theme===e)return;const f=o[e][2].split(" "),h=e==="midnight"||e==="lagoon";c.forEach((l,m)=>a.style.setProperty("--"+l,"#"+f[m])),a.dataset.theme=e,a.dataset.mode=h?"dark":"light",document.querySelector('meta[name="theme-color"]').content="#"+f[0],(r=t==null?void 0:t.systemBars)==null||r.call(t,"#"+f[0],!h)}const s={home:"M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z",entries:"M4 7h16l-4-4M20 17H4l4 4",plans:"M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4",report:"M4 20v-6h3v6zm7 0V4h3v16zm7 0V9h3v11z",settings:"M4 6h4m4 0h8M4 12h10m4 0h2M4 18h2m4 0h10M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m-8 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0",wallet:"M20 9V7H5a2 2 0 0 1 0-4h12v4M3 5v13q0 2 2 2h15v-5M21 10h-5a2.5 2.5 0 1 0 0 5h5Z",card:"M5 5h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M7 15h4",more:"m7 10 5 5 5-5",next:"m9 6 6 6-6 6",close:"m6 6 12 12M18 6 6 18",plus:"M12 5v14M5 12h14",income:"M18 6 6 18M6 7v11h11",expense:"M6 18 18 6M7 6h11v11",check:"m5 12 5 5L20 7",clock:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2",info:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.3",paint:"M12 3a9 9 0 1 0 0 18c4 0 0-5 4-5h2c6 0 3-13-6-13M7 11v.5m4-4v.5m5 1v.5",bell:"M4 17h16c-3-2-2-4-2-8a6 6 0 1 0-12 0c0 4 1 6-2 8m6 3q2 2 4 0",save:"M4 15v4q0 2 2 2h12q2 0 2-2v-4M12 3v12m-5-5 5 5 5-5",chat:"M5 4h14q2 0 2 2v10q0 2-2 2H9l-5 3V6q0-2 1-2M8 9h8m-8 4h5",help:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 5 2l-2 2v.5m0 3v.2",food:"M4 3v6q0 2 3 2t3-2V3M7 3v18M19 21V3q-5 3-5 11h5",cart:"M3 4h3l2 12h10l3-9H7m3 13h.2m7 0h.2",fuel:"M3 21h12M5 21V4h8v17M5 10h8m0 2h2q2 0 2 2v2a2 2 0 1 0 4 0V8l-4-4",parking:"M7 20V4h6a5 5 0 0 1 0 10H7M4 3h.1",bus:"M5 19V5q0-2 2-2h10q2 0 2 2v14H5Zm0-8h14M8 15h.3m7.4 0h.3M7 19v2m10-2v2",tool:"M14 4a6 6 0 0 0-6 8L3 17a3 3 0 0 0 4 4l6-6a6 6 0 0 0 7-7l-4 4-4-4z",power:"M13 2 4 14h7l-1 8L20 9h-8z",phone:"M6 3h12v18H6zM11 17h2",health:"M9 4h6v5h5v6h-5v5H9v-5H4V9h5z",shield:"M12 3 4 6v5q0 6 8 10 8-4 8-10V6ZM9 12l2 2 4-4",shop:"M5 8h14l2 13H3zM9 10V6a3 3 0 1 1 6 0v4",heart:"M12 20 4 12C-1 5 8 1 12 7c4-6 13-2 8 5Z",play:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 8l6 4-6 4z",repeat:"M4 10a8 8 0 0 1 14-4l2 2V3M20 8h-5M20 14a8 8 0 0 1-14 4l-2-2v5m0-5h5",people:"M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21a8 7 0 0 1 16 0M18 5q5 4 0 7m1 3q3 1 3 5",gift:"M3 8h18v4H3zM5 12v9h14v-9m-7-4v13m0-13C3 8 6-2 12 8c6-10 9 0 0 0",book:"M12 6Q7 3 3 5v14q4-2 9 1 5-3 9-1V5q-4-2-9 1v14",work:"M3 7h18v13H3zM9 7V4h6v3M3 12h18m-9 0v2",flight:"M3 11l8-2V5a2 2 0 0 1 4 0v4l6 3v2l-6-1v5l2 2v1l-4-1-4 1v-1l2-2v-5l-8 1z",alert:"M12 3 2 21h20ZM12 10v4m0 3v.2",dots:"M5 12h.5m6.2 0h.6m6.2 0h.5"},n=e=>'<svg class="glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+(s[e]||s.dots)+'"/></svg>',i={home:`
      <g transform="translate(0 1.4)">
        <path d="M10 22 24 10l14 12v14q0 3-3 3h-7V28h-8v11h-7q-3 0-3-3Z" fill="url(#nav-deep)"/>
        <path d="M10 21 24 10l14 11v13q0 3-3 3h-6V27q0-1-1-1h-8q-1 0-1 1v10h-6q-3 0-3-3Z" fill="url(#nav-blue)"/>
        <path d="m9 22 15-13 15 13" stroke="#083577" stroke-width="5.5" transform="translate(0 1.2)"/>
        <path d="m9 22 15-13 15 13" stroke="url(#nav-blue)" stroke-width="5.5"/>
        <path d="m8 21 16-13.5L40 21" stroke="#bcf2ff" opacity=".72"/>
      </g>`,entries:`
      <g transform="translate(1.2 .65) scale(.95)">
        <path d="M9 16h29l-7-7m7 7-7 7M39 32H10l7-7m-7 7 7 7" stroke="#092f7d" stroke-width="6" transform="translate(0 1.1)"/>
        <path d="M9 16h29l-7-7m7 7-7 7" stroke="url(#nav-blue)" stroke-width="6"/>
        <path d="M39 32H10l7-7m-7 7 7 7" stroke="url(#nav-deep)" stroke-width="6"/>
        <path d="M9 14.3h23M31 7.7 38.5 15M39 30.3H15m-5 1L17 24.3" stroke="#b7f0ff" stroke-width="1.2" opacity=".7"/>
      </g>`,plans:`
      <g transform="translate(0 .9)">
        <rect x="8" y="10" width="32" height="31" rx="7" fill="url(#nav-edge)"/>
        <rect x="9" y="10" width="30" height="28.6" rx="6" fill="url(#nav-paper)" stroke="#1370cb" stroke-width="1.7"/>
        <path d="M8 20v-4q0-6 6-6h20q6 0 6 6v4Z" fill="url(#nav-blue)"/>
        <path d="M10 16q0-4.5 5-4.5h18q5 0 5 4.5" stroke="#c2f5ff" opacity=".6"/>
        <path d="M16 8v6M32 8v6" stroke="#084a9f" stroke-width="5.6"/>
        <path d="M16 8v5M32 8v5" stroke="url(#nav-paper)" stroke-width="3.2"/>
        <path d="m17.5 28 4.3 4.2 8.7-8.2" stroke="url(#nav-deep)" stroke-width="4.3"/>
      </g>`,report:`
      <g transform="translate(0 .5)">
        <g fill="url(#nav-edge)">
          <rect x="7" y="24" width="9" height="16" rx="3.5"/>
          <rect x="19.5" y="16" width="9" height="24" rx="3.5"/>
          <rect x="32" y="8" width="9" height="32" rx="3.5"/>
        </g>
        <g fill="url(#nav-blue)">
          <rect x="7" y="23" width="9" height="15" rx="3.5"/>
          <rect x="19.5" y="15" width="9" height="23" rx="3.5"/>
          <rect x="32" y="7" width="9" height="31" rx="3.5"/>
        </g>
        <path d="M9 31v-4q0-2 2-2M21.5 27v-8q0-2 2-2M34 23V11q0-2 2-2" stroke="#bcefff" stroke-width="1.6" opacity=".8"/>
      </g>`,settings:`
      <g transform="translate(2.16 2.16) scale(.91)">
        <defs><path id="nav-cog" fill-rule="evenodd"
          d="M21 6.5Q24 6 27 6.5L28.5 10.5 31 11.6 35 9.8 38.2 13 36.4 17 37.5 19.5 41.5 21Q42 24 41.5 27L37.5 28.5 36.4 31 38.2 35 35 38.2 31 36.4 28.5 37.5 27 41.5Q24 42 21 41.5L19.5 37.5 17 36.4 13 38.2 9.8 35 11.6 31 10.5 28.5 6.5 27Q6 24 6.5 21L10.5 19.5 11.6 17 9.8 13 13 9.8 17 11.6 19.5 10.5ZM24 16a8 8 0 1 0 0 16 8 8 0 1 0 0-16Z"/></defs>
        <use href="#nav-cog" y=".75" fill="url(#nav-edge)" stroke="#0c388c" stroke-width="1.25"/>
        <use href="#nav-cog" y="-.75" fill="url(#nav-blue)" stroke="url(#nav-blue)" stroke-width="1.25"/>
        <path d="M8 24v-2l4-1.5 1.5-4-1.7-3.8L13 11l4 1.6 3.8-1.6L22 7.5h4" stroke="#c5f5ff" opacity=".65" stroke-width="1.4"/>
        <circle cx="24" cy="23.25" r="8" stroke="url(#nav-deep)" stroke-width="1.7"/>
        <circle cx="24" cy="23.25" r="9" stroke="#abe5ff" opacity=".55"/>
      </g>`};function v(e){return'<svg class="nav-tile" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round" focusable="false"><g>'+i[e].trim().replace(/>\s+</g,"><")+"</g></svg>"}function M(e){return Object.entries(o).map(([t,[a,f]])=>'<button class="palette" type="button" data-action="theme" data-key="'+t+'" aria-pressed="'+(t===e)+'"><span>'+a+'</span><svg viewBox="0 0 120 24" width="120" height="24" aria-hidden="true">'+f.split(" ").map((h,r,l)=>'<rect x="'+r*(120/l.length)+'" width="'+(120/l.length+.3)+'" height="24" fill="#'+h+'"/>').join("")+"</svg>"+n("check")+"</button>").join("")}return{themes:o,icon:n,navIcon:v,picker:M,apply:d}})();
