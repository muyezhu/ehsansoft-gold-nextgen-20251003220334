
        import { Card } from '@/packages/ui/src/card';
import { Heading } from '@/packages/ui/src/heading';
import { Input } from '@/packages/ui/src/input';
import { Button } from '@/packages/ui/src/button';
import { useState } from 'react';

        export default function CustomerWalletIrt() {
          const [formData, setFormData] = useState({});

          const handleChange = (e) => {
            const { name, value } = e.target;
            setFormData(prev => ({ ...prev, [name]: value }));
          };

          const handleSubmit = (e) => {
            e.preventDefault();
            alert('Form submitted: ' + JSON.stringify(formData));
          };

          return (
            <Card className="max-w-4xl mx-auto my-8 p-8">
              <Heading size="lg" className="mb-6">ملّی گلد</Heading>
  <p className="mb-4">کیف پول ها 
                      جدید --&gt;</p>
  <p className="mb-4">امنیت
                      جدید --&gt;</p>
  <p className="mb-4">کیف پول ها 
                    جدید --&gt;</p>

<form className="mt-6" onSubmit={(e) => { e.preventDefault(); alert('Form submitted!'); }}>
  <div className="mb-4">
    <label htmlFor="input1" className="block text-sm font-medium mb-1">Input Field</label>
    <Input id="input1" placeholder="Enter value" />
  </div>
  <Button type="submit" variant="gold">Submit</Button>
</form>

            </Card>
          );
        }
