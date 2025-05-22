import { Image } from "@/components/ui/image";
import { ImageUpload } from "@/components/ui/image-upload";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata = {
  title: "Optimized Images | MelliGold",
  description: "Examples of optimized image components"
};

export default function OptimizedImagesPage() {
  return (
    <div className="container py-10">
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">Optimized Images</h1>
          <p className="text-muted-foreground">
            Examples of optimized image components with different configurations
          </p>
        </div>

        <Tabs defaultValue="image">
          <TabsList>
            <TabsTrigger value="image">Image Component</TabsTrigger>
            <TabsTrigger value="upload">Image Upload</TabsTrigger>
          </TabsList>
          <TabsContent value="image" className="space-y-8 pt-6">
            <Card>
              <CardHeader>
                <CardTitle>Basic Usage</CardTitle>
                <CardDescription>
                  The base Image component with default settings
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6 md:grid-cols-2">
                <div>
                  <h3 className="text-sm font-medium mb-2">Standard Image</h3>
                  <Image 
                    src="/images/gold-example.jpg" 
                    width={600} 
                    height={400} 
                    alt="Gold bars with reflective yellow surface" 
                    className="rounded-md"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-medium mb-2">With Aspect Ratio (16/9)</h3>
                  <Image 
                    src="/images/gold-example.jpg" 
                    width={600} 
                    height={400} 
                    alt="Gold bars with reflective yellow surface" 
                    aspectRatio="16/9"
                    className="rounded-md"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Object Fit Options</CardTitle>
                <CardDescription>
                  Different object-fit settings for images
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6 md:grid-cols-3">
                <div>
                  <h3 className="text-sm font-medium mb-2">Object Fit: Cover</h3>
                  <Image 
                    src="/images/gold-example.jpg" 
                    width={300} 
                    height={300} 
                    alt="Gold bars with reflective yellow surface" 
                    aspectRatio="1/1"
                    objectFit="cover"
                    className="rounded-md"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-medium mb-2">Object Fit: Contain</h3>
                  <Image 
                    src="/images/gold-example.jpg" 
                    width={300} 
                    height={300} 
                    alt="Gold bars with reflective yellow surface" 
                    aspectRatio="1/1"
                    objectFit="contain"
                    className="rounded-md"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-medium mb-2">Object Fit: Fill</h3>
                  <Image 
                    src="/images/gold-example.jpg" 
                    width={300} 
                    height={300} 
                    alt="Gold bars with reflective yellow surface" 
                    aspectRatio="1/1"
                    objectFit="fill"
                    className="rounded-md"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>RTL Support</CardTitle>
                <CardDescription>
                  Images with RTL support for mirror flipping in RTL contexts
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6 md:grid-cols-2">
                <div>
                  <h3 className="text-sm font-medium mb-2">Standard (LTR)</h3>
                  <Image 
                    src="/images/gold-example.jpg" 
                    width={600} 
                    height={400} 
                    alt="Gold bars with reflective yellow surface" 
                    className="rounded-md"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-medium mb-2">RTL Mode (Flipped)</h3>
                  <Image 
                    src="/images/gold-example.jpg" 
                    width={600} 
                    height={400} 
                    alt="Gold bars with reflective yellow surface" 
                    rtl={true}
                    className="rounded-md"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Error Handling</CardTitle>
                <CardDescription>
                  Fallback handling for images that fail to load
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6 md:grid-cols-2">
                <div>
                  <h3 className="text-sm font-medium mb-2">Normal Image</h3>
                  <Image 
                    src="/images/gold-example.jpg" 
                    width={600} 
                    height={400} 
                    alt="Gold bars with reflective yellow surface" 
                    className="rounded-md"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-medium mb-2">Invalid Image URL (with fallback)</h3>
                  <Image 
                    src="/images/nonexistent-image.jpg" 
                    width={600} 
                    height={400} 
                    alt="This image doesn't exist and will show a fallback" 
                    className="rounded-md"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="upload" className="space-y-8 pt-6">
            <Card>
              <CardHeader>
                <CardTitle>Image Upload</CardTitle>
                <CardDescription>
                  Interactive image upload component with preview
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6 md:grid-cols-2">
                <div>
                  <h3 className="text-sm font-medium mb-2">Standard Upload</h3>
                  <ImageUpload 
                    onImageUpload={(file) => console.log('Image uploaded:', file.name)}
                    onImageRemove={() => console.log('Image removed')}
                  />
                </div>
                <div>
                  <h3 className="text-sm font-medium mb-2">Square Aspect Ratio</h3>
                  <ImageUpload 
                    onImageUpload={(file) => console.log('Image uploaded:', file.name)}
                    onImageRemove={() => console.log('Image removed')}
                    aspectRatio="square"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Upload Variations</CardTitle>
                <CardDescription>
                  Different configurations for the image upload component
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6 md:grid-cols-3">
                <div>
                  <h3 className="text-sm font-medium mb-2">With Image</h3>
                  <ImageUpload 
                    onImageUpload={(file) => console.log('Image uploaded:', file.name)}
                    onImageRemove={() => console.log('Image removed')}
                    currentImageUrl="/images/gold-example.jpg"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-medium mb-2">Video Aspect Ratio</h3>
                  <ImageUpload 
                    onImageUpload={(file) => console.log('Image uploaded:', file.name)}
                    onImageRemove={() => console.log('Image removed')}
                    aspectRatio="video"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-medium mb-2">Loading State</h3>
                  <ImageUpload 
                    onImageUpload={(file) => console.log('Image uploaded:', file.name)}
                    onImageRemove={() => console.log('Image removed')}
                    isUploading={true}
                    currentImageUrl="/images/gold-example.jpg"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="pt-6 space-y-4">
          <h2 className="text-xl font-semibold">Implementation Details</h2>
          <div className="space-y-2">
            <h3 className="text-md font-medium">Image Component Features</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Lazy loading with blur-up effect</li>
              <li>WebP/AVIF support with format detection</li>
              <li>Responsive sizing with srcSet and sizes</li>
              <li>Aspect ratio control</li>
              <li>Object-fit options</li>
              <li>RTL support for images that need mirroring</li>
              <li>Error handling with fallback images</li>
              <li>Loading skeleton placeholders</li>
            </ul>
          </div>
          <div className="space-y-2">
            <h3 className="text-md font-medium">Image Upload Features</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Drag and drop support</li>
              <li>Image preview with aspect ratio control</li>
              <li>File validation (size, format)</li>
              <li>Error handling and feedback</li>
              <li>Upload and loading states</li>
              <li>Image removal</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
} 