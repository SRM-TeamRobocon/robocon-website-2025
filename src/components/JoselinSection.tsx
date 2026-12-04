/* eslint-disable @next/next/no-img-element */
import LinkedinBoxFillIcon from "remixicon-react/LinkedinBoxFillIcon";
import PixelRevealImage from "@/components/ui/PixelRevealImage";
import Link from "next/link";

const JoselinSection = () => {
    return (
        <section className="relative w-full min-h-screen py-20">
            <div className="relative z-10 mx-auto px-8 md:px-16">
                {/* Main Heading */}
                <h1
                    className="text-white text-5xl md:text-6xl font-bold text-center mb-16"
                >
                    Our Faculty Advisor
                </h1>

                {/* Content Container */}
                <div className="joselin-container flex items-center justify-center gap-12 md:gap-16">
                    {/* Info Section */}
                    <div
                        className="flex-1 text-white max-w-2xl"
                    >
                        <h2 className="text-4xl md:text-5xl font-bold mb-2 text-gray-200">
                            Mr. Joselin Retna Kumar
                        </h2>
                        <p className="text-red font-bold mb-6">
                            Head of Department, EIE (Electronics and Instrumentation Engineering)
                        </p>

                        {/* White Line Divider */}
                        <div className="w-full h-px bg-white mb-5"></div>

                        {/* Description Text */}
                        <div className="space-y-4 mb-8 text-gray-200 opacity-70 leading-relaxed">
                            <p>
                                Seeing the SRM Team Robocon grow has been one of the most rewarding parts of my role at SRM IST. I firmly believe that competitive robotics is not just about engineering machines, but about nurturing problem-solving, creativity, and teamwork among our students. Over the years, I’ve witnessed our team take on challenging problem statements, push technical boundaries from CAD design to PCB development, and translate theory into innovative robots with precision and purpose. Every workshop we conduct be it in SolidWorks, PCB design, or hands-on training reinforces my conviction that experiential learning empowers our students with industry-relevant skills. Their dedication and resilience, especially during competitions like DD Robocon, reflect the spirit of innovation and collaboration that defines SRM Team Robocon
                            </p>
                        </div>

                        

                        {/* LinkedIn Link */}
                        {/* <div className="flex items-center gap-4">
                            <span className="text-lg font-semibold">Connect on LinkedIn:</span>
                            <Link
                                href="https://www.linkedin.com/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="bg-red hover:bg-red/80 text-white font-bold py-3 px-6 transition duration-300 flex items-center gap-2"
                            >
                                <LinkedinBoxFillIcon size={24} />
                                LinkedIn
                            </Link>
                        </div> */}
                    </div>

                    {/* Photo Section */}
                    <div
                        className="joselin-photo flex-shrink-0"
                    >
                        <div className="relative w-[700px] h-100 flex items-center justify-center overflow-hidden hero-clip2">
                            <PixelRevealImage
                                src="/joselin.png"
                                alt="Mr. Joselin Retna Kumar"
                                fill
                                cols={8}
                                rows={8}
                                wrapperClassName="w-full h-full"
                                className="object-cover w-full h-full"
                                unoptimized
                            />
                        </div>
                    </div>
                </div>

            </div>
        </section>
    );
};

export default JoselinSection;
