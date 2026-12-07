import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useAppContext } from "../../context/AppContext";

const CategoriesSection = () => {
    const { categories } = useAppContext();
    const scrollRef = useRef<HTMLDivElement>(null);
    const dragStateRef = useRef({
        isDown: false,
        startX: 0,
        startScrollLeft: 0,
        hasDragged: false,
    });
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const [isDragging, setIsDragging] = useState(false);

    const updateScrollState = useCallback(() => {
        const el = scrollRef.current;
        if (!el) return;
        setCanScrollLeft(el.scrollLeft > 2);
        setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    }, []);

    useEffect(() => {
        const el = scrollRef.current;
        if (!el) return;

        updateScrollState();
        window.addEventListener("resize", updateScrollState);

        let observer: ResizeObserver | undefined;
        if (typeof ResizeObserver !== "undefined") {
            observer = new ResizeObserver(updateScrollState);
            observer.observe(el);
        }

        return () => {
            window.removeEventListener("resize", updateScrollState);
            observer?.disconnect();
        };
    }, [categories.length, updateScrollState]);

    useEffect(() => {
        const handleMouseMove = (e: globalThis.MouseEvent) => {
            const drag = dragStateRef.current;
            const el = scrollRef.current;
            if (!drag.isDown || !el) return;

            const dx = e.clientX - drag.startX;
            if (!drag.hasDragged && Math.abs(dx) > 5) {
                drag.hasDragged = true;
                setIsDragging(true);
            }
            if (drag.hasDragged) {
                el.scrollLeft = drag.startScrollLeft - dx;
            }
        };

        const handleMouseUp = () => {
            const drag = dragStateRef.current;
            if (!drag.isDown) return;
            drag.isDown = false;
            setIsDragging(false);

            if (drag.hasDragged) {
                window.setTimeout(() => {
                    dragStateRef.current.hasDragged = false;
                }, 0);
            }
        };

        window.addEventListener("mousemove", handleMouseMove);
        window.addEventListener("mouseup", handleMouseUp);
        return () => {
            window.removeEventListener("mousemove", handleMouseMove);
            window.removeEventListener("mouseup", handleMouseUp);
        };
    }, []);

    const scrollCategories = (direction: "left" | "right") => {
        const el = scrollRef.current;
        if (!el) return;
        const amount = Math.max(280, Math.round(el.clientWidth * 0.6));
        el.scrollBy({
            left: direction === "left" ? -amount : amount,
            behavior: "smooth",
        });
    };

    const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
        if (e.button !== 0 || !scrollRef.current) return;
        dragStateRef.current = {
            isDown: true,
            startX: e.clientX,
            startScrollLeft: scrollRef.current.scrollLeft,
            hasDragged: false,
        };
    };

    const handleClickCapture = (e: MouseEvent<HTMLDivElement>) => {
        if (dragStateRef.current.hasDragged) {
            e.preventDefault();
            e.stopPropagation();
            dragStateRef.current.hasDragged = false;
        }
    };

    return (
        <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex items-end justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-app-green">Browse Categories</h2>
                    <p className="text-sm text-app-text-light mt-1">
                        Find exactly what you need
                    </p>
                </div>

                {(canScrollLeft || canScrollRight) && (
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => scrollCategories("left")}
                            disabled={!canScrollLeft}
                            aria-label="Scroll categories left"
                            className="size-9 rounded-full border border-app-border bg-white text-app-green flex-center hover:border-app-green/40 hover:bg-app-cream disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronLeftIcon className="size-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => scrollCategories("right")}
                            disabled={!canScrollRight}
                            aria-label="Scroll categories right"
                            className="size-9 rounded-full border border-app-border bg-white text-app-green flex-center hover:border-app-green/40 hover:bg-app-cream disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronRightIcon className="size-4" />
                        </button>
                    </div>
                )}
            </div>

            <div
                ref={scrollRef}
                onScroll={updateScrollState}
                onMouseDown={handleMouseDown}
                onClickCapture={handleClickCapture}
                className={`flex items-center gap-4 overflow-x-auto pb-3 mt-6 select-none ${
                    isDragging ? "cursor-grabbing" : "cursor-grab"
                }`}
            >
                {categories.map((category) => (
                    <Link
                        key={category.slug}
                        to={`/products/${category.slug}`}
                        draggable={false}
                        className="group w-30 sm:w-32 shrink-0 bg-white rounded-xl border border-app-border/80 hover:border-app-green/40 hover:shadow-sm p-3 text-center transition-all"
                    >
                        <div className="aspect-square rounded-lg bg-app-cream p-2.5 flex-center mb-2.5">
                            <img
                                src={category.image}
                                alt={category.name}
                                loading="lazy"
                                draggable={false}
                                className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                            />
                        </div>
                        <span className="text-xs font-medium text-app-text group-hover:text-app-green line-clamp-1">
                            {category.name}
                        </span>
                    </Link>
                ))}
            </div>
        </section>
    );
};

export default CategoriesSection;
