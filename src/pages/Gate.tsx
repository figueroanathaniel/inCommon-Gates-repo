import { Link } from "react-router";
import { Shell, GhostButton } from "@/components/academy/chrome";
import { api } from "@/providers/data";
import bambooSmall from "@/assets/gate-bamboo-small.webp";
import bamboo from "@/assets/gate-bamboo.webp";
import { BrandDoor } from "@/components/academy/brand";
import { useT, useZh } from "@/lib/lang";

export default function Gate() {
  const stone = api.stone.useQuery();
  const zh = useZh();
  const t = useT();
  const f = zh ? "font-han" : "font-gloss";
  return (
    <Shell plaque={false}>
      <section className="gate-opening">
        <img className="gate-bamboo" src={bamboo} srcSet={`${bambooSmall} 360w, ${bamboo} 720w`}
          sizes="min(35vw, 400px)" alt="" width={720} height={1080} fetchPriority="high"
          onLoad={event => { event.currentTarget.dataset.painted = ""; }} />
        <div className="gate-title">
          <span className="gate-name">{t("BaZi", "八字")}</span>
          <h1 className={zh ? "font-han" : "font-gloss"}>
            {zh ? "八字書院" : <>The Eight Characters <em>Academy</em></>}
          </h1>
          <p className="gate-motto">{t("Four pillars, eight characters, and a life read in its own grammar.", "四柱八字，一生以其本有之文法讀之。")}</p>
        </div>
        <div className="gate-invitation">
          <p className={f + " max-w-xl text-[17px] leading-relaxed text-[rgba(var(--txr),.85)]"}>
            {t(
              "The art was always handed over slowly, with one reader, one listener and one chart between them. This house keeps that pace and opens its door wider. Whoever comes in gets the scrolls whole and in their order, as if each had been unrolled for them alone.",
              "此術向來傳得緩慢：一位讀者，一位聽者，一張命盤居於其間。書院守此緩慢，而將門開得更寬。入門者得諸卷之全，依序而讀，如每卷專為其一人展開。",
            )}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3 min-[820px]:mt-8">
            <BrandDoor to="/hall">{t("Enter the hall", "入廳")}</BrandDoor>
            <GhostButton to="/stone">{t("Stand before the Destiny Chart", "往命盤之前")}</GhostButton>
          </div>

          <p className={f + " mt-5 text-[13px] text-[rgba(var(--txr),.66)]"}>
            {stone.data
              ? zh
                ? `本命已銘：${stone.data.labelZh}。堂中諸卷皆書於其上。`
                : `Your Nature stands inscribed as ${stone.data.label}. Every scroll in the hall is written on it.`
              : t("Your Nature stands veiled. Once it is inscribed, every scroll can be found written on it.", "本命尚蒙。一經銘定，諸卷皆可見書於其上。")}
          </p>
        </div>
      </section>


      {/* What the house keeps */}
      <section className="grid gap-14 py-20 min-[820px]:grid-cols-3 min-[820px]:gap-10">
        {[
          {
            hanzi: "八字",
            english: "BaZi",
            text: "The year, the month, the day and the hour of a birth, written as eight characters and read as one life. Root, sprout, flower and fruit.",
            zhText: "生之年、月、日、時，書為八字，讀為一生：根、苗、花、實。",
          },
          {
            hanzi: "五行",
            english: "The Five Phases",
            text: "Wood, fire, earth, metal and water are movements. They turn in the generating ring, and the overcoming star governs them.",
            zhText: "木火土金水，皆為運行，旋於相生之環，制於相剋之星。",
          },
          {
            hanzi: "命盤",
            english: "Your Nature",
            text: "One true chart set at the centre of the hall. Every scroll comes back to it, and by the last one the grammar of the art is something you have seen written in a life.",
            zhText: "一張真盤置於堂中。諸卷皆回歸於它，直至此術之文法，成為你在一生中親見所書者。",
          },
        ].map((c) => (
          <div key={c.english} className="border-t pt-6" style={{ borderColor: "rgba(var(--ac2r),.35)" }}>
            {zh ? (
              <h2 className="font-han text-[30px] font-bold text-[var(--tx)]">{c.hanzi}</h2>
            ) : (
              <h2 className="font-gloss text-[22px] font-semibold text-[var(--tx)]">{c.english}</h2>
            )}
            <p className={f + " mt-4 text-[15px] leading-relaxed text-[rgba(var(--txr),.7)]"}>{zh ? c.zhText : c.text}</p>
          </div>
        ))}
      </section>

      <section className="pb-10">
        <div className="border px-6 py-10 text-center min-[820px]:px-16" style={{ borderColor: "rgba(var(--ac2r),.35)", background: "rgba(var(--sfr),.84)" }}>
          {zh ? (
            <>
              <p className="font-han text-[22px] font-semibold tracking-[0.2em] text-[var(--paper)]">命好不如運好，運好不如流年好</p>
              <p className="font-han mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-[rgba(var(--txr),.65)]">
                《滴天髓》守其分寸：順其紋理者為福。命盤示其紋理。
              </p>
            </>
          ) : (
            <>
              <p className="font-gloss text-[20px] font-semibold italic text-[var(--paper)]">A fine chart is not the equal of a fine decade, and a fine decade is not the equal of a fine year.</p>
              <p className="font-gloss mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-[rgba(var(--txr),.65)]">
                The Marrow of Heaven's Drops keeps the measure. Going with the grain is fortune. The chart shows the grain.
              </p>
            </>
          )}
          <div className="mt-8 flex justify-center">
            <Link
              to="/scroll/yuan"
              className={(zh ? "font-han tracking-[0.2em]" : "font-gloss uppercase tracking-[0.16em]") + " inline-flex min-h-[44px] items-center px-6 text-[14px] text-[var(--jade-tx)] transition-opacity duration-200 hover:opacity-75"}
            >
              {t("Begin with the Prologue", "自緣起始")}
            </Link>
          </div>
        </div>
      </section>
    </Shell>
  );
}
