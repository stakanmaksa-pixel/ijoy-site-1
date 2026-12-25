import Image from "next/image";
import { catalogPhotoStyle } from "@/lib/catalogPhotos";
import s from "./CategoryAccessories.module.css";

// Coordinates are in the original, uncropped product canvases.
function Tablet({ src }: { src: string }) {
  return <>
    <span className={s.back}>
      <Image className={s.panel} alt="" src={src} width={1200} height={1200} unoptimized />
    </span>
    <span className={s.front}>
      <span className={s.glass}>
        <Image className={s.panel} alt="" src={src} width={1200} height={1200} unoptimized />
        <span className={s.display} />
      </span>
      <span className={s.pencil}><span className={s.barrel} /></span>
    </span>
  </>;
}

function Console({ src }: { src: string }) {
  return <>
    <svg className={s.rail} viewBox="0 0 1200 1336" fill="none" strokeLinecap="round">
      <path pathLength="1" d="M842 56C870 310 893 847 896 1228" />
      <path pathLength="1" d="M1015 56C990 310 965 847 961 1228" />
    </svg>
    <span className={s.shadow} />
    <span className={s.controller}>
      <Image className={s.photo} alt="" src={src} width={1200} height={1336} unoptimized />
      <svg className={s.padLight} viewBox="0 0 1200 1336" fill="none">
        <path d="M182 953L198 1030Q202 1053 219 1055M416 953L400 1030Q396 1053 379 1055" />
      </svg>
    </span>
  </>;
}

function Breeze() {
  return <svg className={s.air} viewBox="0 0 1200 900" fill="none" strokeLinecap="round">
    <path pathLength="1" d="M894 78C1030 75 1098 4 1318 36" />
    <path pathLength="1" d="M894 147C1034 143 1152 214 1320 152" />
    <path pathLength="1" d="M894 191C1097 199 1106 307 1303 280" />
    <path pathLength="1" d="M894 104C1062 97 1130 40 1270 94" />
    <path pathLength="1" d="M894 169C1041 166 1128 275 1312 210" />
    <path pathLength="1" d="M894 121C1102 128 1180 73 1312 141" />
    <circle cx="445" cy="133" r="52" />
  </svg>;
}

export function CategoryAccessories({ slug, src }: { slug: string; src: string }) {
  const game = slug === "igrovye-pristavki";
  const dryer = slug === "daisony";
  return <span className={s.canvas} aria-hidden="true">
    <span className={game ? s.console : dryer ? s.dryer : s.square}>
      {slug === "planshety" ? <Tablet src={src} /> :
        <Image className={s.photo} alt="" src={src} width={1200} height={game ? 1336 : dryer ? 900 : 1200}
          style={catalogPhotoStyle(src)} unoptimized />}
      {dryer && <Breeze />}
      {game && <Console src={src} />}
    </span>
  </span>;
}
