import { Metadata } from "next";
import { SkipToContent } from "@/components/a11y/skip-to-content";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Accessibility Examples | MelliGold NextGen",
  description: "Examples of accessibility features in MelliGold NextGen",
};

export default function AccessibilityExamplesPage() {
  return (
    <div className="container mx-auto py-10">
      <SkipToContent contentId="main-content" />
      
      <header className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Accessibility Examples</h1>
        <p className="text-muted-foreground">
          This page demonstrates the accessibility features implemented in MelliGold NextGen.
        </p>
      </header>
      
      <main id="main-content" tabIndex={-1} className="space-y-8">
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Skip to Content</h2>
          <p>
            Press Tab when the page loads to reveal the "Skip to Content" link, which allows keyboard users to bypass navigation.
          </p>
          <Card>
            <CardHeader>
              <CardTitle>How to Test</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="list-decimal pl-5 space-y-2">
                <li>Reload this page</li>
                <li>Press the Tab key once</li>
                <li>The "Skip to Content" link will appear at the top of the page</li>
                <li>Press Enter to activate it</li>
                <li>Focus will move to the main content area, bypassing navigation</li>
              </ol>
            </CardContent>
          </Card>
        </section>
        
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Accessible Dialog</h2>
          <p>
            The Dialog component has been enhanced with keyboard navigation, focus management, and proper ARIA attributes.
          </p>
          <Card>
            <CardHeader>
              <CardTitle>Dialog Example</CardTitle>
              <CardDescription>
                This dialog traps focus and can be navigated with the keyboard.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>Open Accessible Dialog</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Accessible Dialog</DialogTitle>
                    <DialogDescription>
                      This dialog traps focus, ensuring keyboard users can't accidentally tab outside of it.
                      Try tabbing through the elements and notice how focus stays within the dialog.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="py-4">
                    <p>
                      The dialog has the following accessibility features:
                    </p>
                    <ul className="list-disc pl-5 py-2">
                      <li>Focus is trapped within the dialog</li>
                      <li>Escape key closes the dialog</li>
                      <li>Proper ARIA attributes for screen readers</li>
                      <li>Focus returns to the trigger button when closed</li>
                    </ul>
                    <div className="grid grid-cols-2 gap-2 my-4">
                      <Button variant="outline">Tab to me</Button>
                      <Button variant="outline">And me</Button>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit">Save Changes</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </section>
        
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Keyboard Navigation</h2>
          <p>
            Components have been enhanced with keyboard navigation support.
          </p>
          <Card>
            <CardHeader>
              <CardTitle>Keyboard Navigation Example</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Button>Tab through these</Button>
                <Button variant="secondary">Using keyboard</Button>
                <Button variant="outline">Navigation</Button>
              </div>
            </CardContent>
            <CardFooter>
              <p className="text-sm text-muted-foreground">
                All interactive elements can be navigated using the Tab key and activated with Enter or Space.
              </p>
            </CardFooter>
          </Card>
        </section>
        
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Screen Reader Support</h2>
          <p>
            Components have proper ARIA attributes and screen reader announcements.
          </p>
          <Card>
            <CardHeader>
              <CardTitle>Screen Reader Features</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc pl-5 space-y-2">
                <li>Proper heading structure for navigation</li>
                <li>ARIA labels for interactive elements</li>
                <li>Hidden text for screen readers where needed</li>
                <li>Announcements for dynamic content changes</li>
              </ul>
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
} 