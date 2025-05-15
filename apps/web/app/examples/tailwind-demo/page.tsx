import ResponsiveExample from "@/components/ui/ResponsiveExample";

export default function TailwindDemoPage() {
  return (
    <div className="container mx-auto py-10 px-4">
      <h1 className="text-3xl font-bold mb-8">Tailwind Features Demo</h1>
      <ResponsiveExample />

      <div className="mt-12 prose dark:prose-invert max-w-none">
        <h2>Implementation Details</h2>
        <p>
          This demo showcases the three major improvements to our Tailwind configuration:
        </p>
        
        <h3>1. Enhanced Responsive Breakpoints</h3>
        <pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded overflow-x-auto">
          <code>{`screens: {
  'xs': '320px',    // Extra small screens, mobile portrait
  'sm': '480px',    // Small screens, mobile landscape
  'md': '768px',    // Medium screens, tablets
  'lg': '1024px',   // Large screens, desktops
  'xl': '1280px',   // Extra large screens, large desktops
  '2xl': '1536px',  // 2x extra large screens, very large desktops
},`}</code>
        </pre>
        
        <h3>2. RTL Support for Right-to-Left Languages</h3>
        <p>
          Use the <code>rtl:</code> prefix for classes that should apply only in RTL mode:
        </p>
        <pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded overflow-x-auto">
          <code>{`<div className="flex space-x-4 rtl:space-x-reverse">
  <div className="text-left rtl:text-right">Text aligned properly</div>
</div>`}</code>
        </pre>
        
        <h3>3. Dark Mode with Class-Based Toggle</h3>
        <p>
          Use the <code>dark:</code> prefix for classes that should apply in dark mode:
        </p>
        <pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded overflow-x-auto">
          <code>{`<div className="bg-white text-black dark:bg-gray-800 dark:text-white">
  Content with automatic dark mode styling
</div>`}</code>
        </pre>
      </div>
    </div>
  );
} 