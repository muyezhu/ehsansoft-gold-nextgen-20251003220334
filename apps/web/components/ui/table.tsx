import * as React from "react";
import { cn } from "../../lib/utils";

const Table = React.forwardRef<
  HTMLTableElement,
  React.HTMLAttributes<HTMLTableElement> & { responsive?: boolean }
>(({ className, responsive = true, ...props }, ref) => (
  <div className={cn(
    "w-full",
    responsive && "overflow-x-auto scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent"
  )}>
    <table
      ref={ref}
      className={cn("w-full caption-bottom text-sm", className)}
      {...props}
    />
  </div>
));
Table.displayName = "Table";

const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead ref={ref} className={cn("[&_tr]:border-b", className)} {...props} />
));
TableHeader.displayName = "TableHeader";

const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn("[&_tr:last-child]:border-0", className)}
    {...props}
  />
));
TableBody.displayName = "TableBody";

const TableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tfoot
    ref={ref}
    className={cn("bg-primary-50 font-medium text-primary-foreground", className)}
    {...props}
  />
));
TableFooter.displayName = "TableFooter";

const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement>
>(({ className, ...props }, ref) => (
  <tr
    ref={ref}
    className={cn(
      "border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted",
      className
    )}
    {...props}
  />
));
TableRow.displayName = "TableRow";

const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <th
    ref={ref}
    className={cn(
      "h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0 rtl:text-right",
      className
    )}
    {...props}
  />
));
TableHead.displayName = "TableHead";

const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <td
    ref={ref}
    className={cn("p-4 align-middle [&:has([role=checkbox])]:pr-0 rtl:text-right", className)}
    {...props}
  />
));
TableCell.displayName = "TableCell";

const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption
    ref={ref}
    className={cn("mt-4 text-sm text-muted-foreground", className)}
    {...props}
  />
));
TableCaption.displayName = "TableCaption";

// Enhanced responsive table wrapper with better mobile support
const ResponsiveTable = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { 
    children: React.ReactNode; 
    maxWidth?: string; 
    showScrollIndicator?: boolean;
  }
>(({ className, children, maxWidth, showScrollIndicator = true, ...props }, ref) => {
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  // Monitor scrolling capabilities
  React.useEffect(() => {
    if (!scrollRef.current || !showScrollIndicator) return;
    
    const checkScroll = () => {
      const el = scrollRef.current;
      if (!el) return;
      
      const canScrollLeftNow = el.scrollLeft > 0;
      const canScrollRightNow = el.scrollLeft < el.scrollWidth - el.clientWidth - 1;

      if (canScrollLeft !== canScrollLeftNow) {
        setCanScrollLeft(canScrollLeftNow);
      }
      if (canScrollRight !== canScrollRightNow) {
        setCanScrollRight(canScrollRightNow);
      }
    };

    // Check initially and on resize
    checkScroll();
    window.addEventListener("resize", checkScroll);
    
    // Check when scrolling
    const currentRef = scrollRef.current;
    currentRef?.addEventListener("scroll", checkScroll);
    
    return () => {
      window.removeEventListener("resize", checkScroll);
      currentRef?.removeEventListener("scroll", checkScroll);
    };
  }, [canScrollLeft, canScrollRight, showScrollIndicator]);
  
  return (
    <div 
      ref={ref}
      className={cn("w-full overflow-hidden", className)}
      {...props}
    >
      <div 
        ref={scrollRef}
        className={cn(
          "overflow-x-auto scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent",
          "pb-2 -mx-4 px-4 sm:mx-0 sm:px-0", // Negative margin to extend scrollable area on mobile
          "relative",
          maxWidth && `max-w-[${maxWidth}]`
        )}
      >
        {/* Scroll indicators */}
        {showScrollIndicator && (
          <>
            <div className={cn(
              "absolute top-0 left-0 bottom-0 w-8 pointer-events-none z-10 bg-gradient-to-r from-background to-transparent rtl:left-auto rtl:right-0 rtl:bg-gradient-to-l",
              canScrollLeft ? "opacity-100" : "opacity-0"
            )} />
            <div className={cn(
              "absolute top-0 right-0 bottom-0 w-8 pointer-events-none z-10 bg-gradient-to-l from-background to-transparent rtl:right-auto rtl:left-0 rtl:bg-gradient-to-r",
              canScrollRight ? "opacity-100" : "opacity-0"
            )} />
          </>
        )}
        {children}
      </div>
    </div>
  );
});
ResponsiveTable.displayName = "ResponsiveTable";

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
  ResponsiveTable,
}; 