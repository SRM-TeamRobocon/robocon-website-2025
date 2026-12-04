import InstagramFillIcon from "remixicon-react/InstagramFillIcon";
import PixelRevealImage from "@/components/ui/PixelRevealImage";
import LinkedinBoxFillIcon from "remixicon-react/LinkedinBoxFillIcon";
import { ExternalLink } from "lucide-react";
import Link from "next/link";

export interface MemberCardPropsType {
  Name: string;
  Designation: string;
  Portfolio?: string;
  Linkedin?: string;
  Instagram?: string;
  ImageUrl?:string;
}

export default function MemberCard({
  Name,
  Designation,
  Portfolio,
  Linkedin,
  Instagram,
  ImageUrl
}: MemberCardPropsType) {
  const isSupabaseImage = /^https:\/\/[^/]+\.supabase\.co\//.test(ImageUrl ?? "");
  return (
    <article>
      <div className="group w-[300px] h-[300px] [perspective:1000px] overflow-hidden">
        <div className="relative h-full w-full shadow-xl transition-all duration-500 [transform-style:preserve-3d] group-focus:[transform:rotateY(180deg)] group-hover:[transform:rotateY(180deg)]">
          <div className="absolute inset-0 bg-neutral-950 flex">
            <PixelRevealImage
              src={`${ImageUrl}`}
              alt={`${Name} — ${Designation}`}
              fill
              sizes="300px"
              cols={8}
              rows={8}
              wrapperClassName="w-full h-full"
              className="h-full w-full object-cover"
              unoptimized={!isSupabaseImage}
            />
            <h1 className="text-xl absolute bottom-2 z-10 w-full bg-black/50 text-white group-hover:hidden text-center">
              {Name} <br /> <p className="text-lg">{Designation}</p>{" "}
            </h1>
          </div>
          <div className="absolute inset-0 h-full w-full bg-red/80 text-center text-slate-200 [transform:rotateY(180deg)] [backface-visibility:hidden] flex flex-col items-center justify-center gap-3 py-5 px-3">
            <div className="flex gap-5 m-4">
              {Portfolio ? (
                <Link href={Portfolio} target="_blank" rel="noopener noreferrer" aria-label={`${Name}'s portfolio`}>
                  <ExternalLink size={42} className="hover:scale-105 hover:cursor-pointer" />
                </Link>
              ) : null}
              {Linkedin ? (
                <Link href={Linkedin}>
                <LinkedinBoxFillIcon
                  size={50}
                  className="hover:fill-white hover:scale-105 hover:cursor-pointer"
                />
                </Link>
              ) : null}
              {Instagram ? (
                <Link href={Instagram}>
                <InstagramFillIcon
                  size={50}
                  className="hover:fill-white hover:scale-105 hover:cursor-pointer"
                />
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
