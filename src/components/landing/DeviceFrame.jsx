import Image from "next/image";

const METAL = "bg-gradient-to-b from-[#f4f4f6] via-[#a6a7b0] to-[#6d6e78]";

/**
 * A picture of the product in a laptop, in a phone or as a sheet of paper. The light metal edge and the
 * brand glow behind it keep a dark screen apart from the dark page.
 */
export default function DeviceFrame({ kind = "laptop", src, alt, width, height, sizes, priority = false, className = "" }) {
  const image = <Image src={src} alt={alt} width={width} height={height} sizes={sizes} priority={priority} className="block h-auto w-full" />;
  return (
    <div className={`relative isolate mx-auto ${kind === "laptop" ? "w-full" : kind === "phone" ? "w-[min(78%,300px)]" : "w-[min(88%,340px)]"} ${className}`}>
      <div aria-hidden="true" className="absolute -inset-x-[6%] -inset-y-[8%] -z-10 rounded-full bg-gradient-to-r from-[#ff3d8b] via-[#ff9a3d] to-[#ffd23d] opacity-45 blur-[56px] sm:blur-[80px]" />
      {kind === "laptop" && (
        <>
          <div className={`mx-[5%] rounded-t-[14px] p-[2px] pb-0 sm:rounded-t-[22px] ${METAL}`}>
            <div className="rounded-t-[12px] bg-[#08080a] px-[1.4%] pb-[1.6%] pt-[1.4%] sm:rounded-t-[20px]"><div className="overflow-hidden rounded-[4px] sm:rounded-[8px]">{image}</div></div>
          </div>
          <div aria-hidden="true" className={`relative h-3 rounded-b-[12px] rounded-t-[2px] shadow-[0_30px_50px_rgba(0,0,0,0.6)] sm:h-[18px] sm:rounded-b-[18px] ${METAL}`}>
            <span className="absolute left-1/2 top-0 h-1/2 w-[15%] -translate-x-1/2 rounded-b-[8px] bg-[#7b7c86]" />
          </div>
        </>
      )}
      {kind === "phone" && (
        <div className={`rounded-[44px] p-[3px] shadow-[0_30px_60px_rgba(0,0,0,0.6)] ${METAL}`}>
          <div className="rounded-[41px] bg-[#08080a] p-[9px]"><div className="overflow-hidden rounded-[32px]">{image}</div></div>
        </div>
      )}
      {kind === "paper" && <div className="overflow-hidden rounded-md shadow-[0_30px_60px_rgba(0,0,0,0.6)] ring-2 ring-white/70">{image}</div>}
    </div>
  );
}
