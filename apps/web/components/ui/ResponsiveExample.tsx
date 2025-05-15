"use client";

import React from "react";
import DarkModeToggle from "./DarkModeToggle";

export function ResponsiveExample() {
  const [isRTL, setIsRTL] = React.useState(false);

  const toggleDirection = () => {
    const newDirection = !isRTL;
    setIsRTL(newDirection);
    document.documentElement.dir = newDirection ? "rtl" : "ltr";
  };

  return (
    <div className="p-6 bg-white dark:bg-dark-card rounded-lg shadow-card dark:shadow-dark-card">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-dark-DEFAULT">
          Responsive &amp; RTL Demo
        </h2>
        <div className="flex space-x-4 rtl:space-x-reverse">
          <button
            onClick={toggleDirection}
            className="px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded transition-colors"
          >
            {isRTL ? "Switch to LTR" : "Switch to RTL"}
          </button>
          <DarkModeToggle />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[1, 2, 3, 4].map((item) => (
          <div 
            key={item}
            className="p-4 border border-gray-200 dark:border-gray-700 rounded-md bg-gray-50 dark:bg-dark-hover"
          >
            <p className="font-medium text-gray-700 dark:text-dark-DEFAULT text-center">Item {item}</p>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <div className="p-4 bg-blue-100 dark:bg-blue-900 text-start rtl:text-right rounded-md">
          <p className="text-blue-800 dark:text-blue-100">
            This text aligns to the start (left in LTR, right in RTL)
          </p>
        </div>
        
        <div className="p-4 bg-green-100 dark:bg-green-900 text-end rtl:text-left rounded-md">
          <p className="text-green-800 dark:text-green-100">
            This text aligns to the end (right in LTR, left in RTL)
          </p>
        </div>

        <div className="flex rtl:flex-row-reverse space-x-4 rtl:space-x-reverse p-4 bg-amber-100 dark:bg-amber-900 rounded-md">
          <div className="w-16 h-16 bg-amber-500 rounded-md"></div>
          <div className="flex-1">
            <p className="text-amber-800 dark:text-amber-100">
              This box uses flex with rtl:flex-row-reverse and space-x with rtl:space-x-reverse
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 space-y-4">
        <h3 className="text-xl font-semibold text-gray-800 dark:text-dark-DEFAULT">Responsive Breakpoints</h3>
        <div className="p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md">
          <p className="xs:text-red-500 sm:text-orange-500 md:text-yellow-500 lg:text-green-500 xl:text-blue-500 2xl:text-purple-500 font-bold">
            This text changes color based on screen size:
            <span className="xs:inline sm:hidden"> xs breakpoint (320px+)</span>
            <span className="xs:hidden sm:inline md:hidden"> sm breakpoint (480px+)</span>
            <span className="xs:hidden md:inline lg:hidden"> md breakpoint (768px+)</span>
            <span className="xs:hidden lg:inline xl:hidden"> lg breakpoint (1024px+)</span>
            <span className="xs:hidden xl:inline 2xl:hidden"> xl breakpoint (1280px+)</span>
            <span className="xs:hidden 2xl:inline"> 2xl breakpoint (1536px+)</span>
          </p>
        </div>
      </div>

      <div className="mt-8">
        <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-md">
          <p className="text-gray-700 dark:text-gray-300">
            This component demonstrates all three features:
          </p>
          <ul className="list-disc list-inside mt-2 space-y-1 text-gray-600 dark:text-gray-400">
            <li className="ps-4 rtl:pe-4 rtl:ps-0">Responsive breakpoints (xs through 2xl)</li>
            <li className="ps-4 rtl:pe-4 rtl:ps-0">Right-to-left support with <code className="text-primary">rtl:</code> prefix</li>
            <li className="ps-4 rtl:pe-4 rtl:ps-0">Dark mode with <code className="text-primary">dark:</code> prefix</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default ResponsiveExample; 