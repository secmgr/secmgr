const BOOT = [
  "(function(){try{",
  'var r=document.documentElement,t=window.localStorage.getItem("secmgr-home-theme");',
  'if(t!=="light"&&t!=="dark"){var p=JSON.parse(window.localStorage.getItem("secmgr.prefs")||"{}");t=p&&p.theme}',
  'if(t==="light"||t==="dark")r.setAttribute("data-theme",t)',
  "}catch(e){}})();",
].join("");

export function ThemeBoot() {
  return <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
}
