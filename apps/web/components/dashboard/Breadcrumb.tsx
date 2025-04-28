import { ChevronLeft, Home } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Breadcrumb() {
  const pathname = usePathname();
  const paths = pathname.split("/").filter(Boolean);

  return (
    <nav className="mb-4 flex" aria-label="Breadcrumb">
      <ol className="inline-flex items-center space-x-1 md:space-x-3 space-x-reverse">
        <li className="inline-flex items-center">
          <Link
            href="/dashboard"
            className="inline-flex items-center text-sm font-medium text-gray-700 hover:text-blue-600"
          >
            <Home className="ml-2 h-4 w-4" />
            داشبورد
          </Link>
        </li>

        {paths.map((path, index) => {
          if (path === "dashboard") return null;
          
          const href = `/${paths.slice(0, index + 1).join("/")}`;
          const isLast = index === paths.length - 1;
          
          // Convert path to display text
          const displayText = path
            .split("-")
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");

          return (
            <li key={path}>
              <div className="flex items-center">
                <ChevronLeft className="h-4 w-4 text-gray-400" />
                {isLast ? (
                  <span className="mr-1 text-sm font-medium text-gray-500 md:mr-2">
                    {displayText}
                  </span>
                ) : (
                  <Link
                    href={href}
                    className="mr-1 text-sm font-medium text-gray-700 hover:text-blue-600 md:mr-2"
                  >
                    {displayText}
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
} 