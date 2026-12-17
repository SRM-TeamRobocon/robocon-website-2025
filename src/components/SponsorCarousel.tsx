"use client";

import { Swiper, SwiperSlide } from "swiper/react";
import sponsors from "@/../public/sponsors/sponsorsData.js";
import { useEffect, useState } from "react";
import PixelRevealImage from "@/components/ui/PixelRevealImage";

// Import Swiper styles
import "swiper/css";

// import required modules
import { Autoplay } from "swiper/modules";

export default function SponsorCarousel() {
  const [windowWidth, setWindowWidth] = useState(400);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="my-10 w-screen">
      <Swiper
        slidesPerView={windowWidth / 300 <= 5 ? windowWidth / 300 : 5}
        spaceBetween={0}
        centeredSlides={true}
        autoplay={{
          delay: 1000,
          disableOnInteraction: false,
          reverseDirection: true,
        }}
        loop={true}
        modules={[Autoplay]}
        className="mySwiper"
      >
        {sponsors.map((sponsor, key) => {
          return (
            <SwiperSlide
              className=" bg-white w-44 sponsor-clip flex justify-center items-center py-5 pr-5 pl-20"
              key={key}
            >
              <PixelRevealImage
                src={`/sponsors/${sponsor}`}
                alt={sponsor}
                height={150}
                width={150}
                unoptimized
                cols={6}
                rows={5}
                surface="light"
                className="object-contain"
              />
            </SwiperSlide>
          );
        })}
      </Swiper>
    </div>
  );
}
