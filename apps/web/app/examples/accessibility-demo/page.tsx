"use client";

import React, { useState, FormEvent } from 'react';
import { AccessibleForm, FormField } from '@/components/ui/AccessibleForm';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { SkipLink, FocusScope, LiveRegion, AccessibleIcon } from '@/components/ui/AccessibilityUtils';
import { KeyboardNavMenu } from '@/components/ui/KeyboardNavMenu';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { Mail, Phone, User, Info, Calendar } from 'lucide-react';

export default function AccessibilityDemoPage() {
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
    category: ''
  });
  
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitStatus, setSubmitStatus] = useState<{error?: string; success?: string}>({});
  const [announcement, setAnnouncement] = useState('');
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormState(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };
  
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    
    if (!formState.name.trim()) {
      errors.name = 'Name is required';
    }
    
    if (!formState.email.trim()) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formState.email)) {
      errors.email = 'Please enter a valid email address';
    }
    
    if (formState.phone && !/^\+?[0-9\s\-()]{8,20}$/.test(formState.phone)) {
      errors.phone = 'Please enter a valid phone number';
    }
    
    if (!formState.message.trim()) {
      errors.message = 'Message is required';
    } else if (formState.message.trim().length < 10) {
      errors.message = 'Message must be at least 10 characters';
    }
    
    if (!formState.category) {
      errors.category = 'Please select a category';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    setSubmitStatus({});
    
    if (validateForm()) {
      // Simulate API call
      setTimeout(() => {
        setSubmitStatus({ success: 'Form submitted successfully!' });
        setAnnouncement('Form submitted successfully!');
        
        // Reset form after successful submission
        setFormState({
          name: '',
          email: '',
          phone: '',
          message: '',
          category: ''
        });
      }, 1000);
    } else {
      setSubmitStatus({ error: 'Please correct the errors in the form' });
      setAnnouncement('Form has errors. Please review and correct them.');
    }
  };
  
  const handleCategorySelect = (category: string) => {
    setFormState(prev => ({ ...prev, category }));
    
    // Clear category error if it exists
    if (formErrors.category) {
      setFormErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.category;
        return newErrors;
      });
    }
  };
  
  const categories = [
    { id: 'general', label: 'General Inquiry' },
    { id: 'support', label: 'Technical Support' },
    { id: 'billing', label: 'Billing Question' },
    { id: 'feedback', label: 'Product Feedback' }
  ];
  
  return (
    <main className="container mx-auto py-12">
      <SkipLink />
      <LiveRegion>{announcement}</LiveRegion>
      
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Accessibility Features Demo</h1>
          <LanguageSwitcher variant="button" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Keyboard Navigation Menu</h2>
            <p className="mb-4 text-muted-foreground">
              Try navigating this menu with keyboard: Tab to focus, Arrow keys to navigate, Enter to select.
            </p>
            
            <div className="border rounded-md overflow-hidden">
              <KeyboardNavMenu
                id="demo-menu"
                options={[
                  { id: 'home', label: 'Home' },
                  { id: 'about', label: 'About Us' },
                  { id: 'services', label: 'Our Services' },
                  { id: 'disabled', label: 'Disabled Option', disabled: true },
                  { id: 'contact', label: 'Contact Us' }
                ]}
                onSelect={(id) => setAnnouncement(`You selected: ${id}`)}
                title="Demo Navigation"
                className="w-full"
              />
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Focus Management</h2>
            <p className="mb-4 text-muted-foreground">
              This section demonstrates focus trapping. Focus won't leave this container when active.
            </p>
            
            <FocusScope trapped={true}>
              <div className="border p-4 rounded-md flex flex-col gap-4" tabIndex={-1}>
                <p className="text-sm">Focus is trapped in this box. Try tabbing through elements.</p>
                <input 
                  type="text" 
                  placeholder="First input" 
                  className="border p-2 rounded"
                  aria-label="First input in focus trap"
                />
                <input 
                  type="text" 
                  placeholder="Second input" 
                  className="border p-2 rounded"
                  aria-label="Second input in focus trap"
                />
                <button 
                  className="px-4 py-2 bg-primary text-white rounded"
                  aria-label="Button in focus trap"
                >
                  Focusable Button
                </button>
              </div>
            </FocusScope>
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow">
          <AccessibleForm
            id="contact-form"
            title="Accessible Contact Form"
            description="All fields have proper labels, error states, and are announced to screen readers."
            onSubmit={handleSubmit}
            submitError={submitStatus.error}
            submitSuccess={submitStatus.success}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                id="name"
                label="Full Name"
                required
                error={formErrors.name}
              >
                <div className="flex">
                  <span className="inline-flex items-center px-3 bg-muted border-r border-input rounded-s-md">
                    <AccessibleIcon icon={User} label="User" className="h-4 w-4 text-muted-foreground" />
                  </span>
                  <Input 
                    id="name"
                    name="name"
                    value={formState.name}
                    onChange={handleInputChange}
                    placeholder="Enter your full name"
                    className="rounded-s-none"
                    aria-required="true"
                    aria-invalid={Boolean(formErrors.name)}
                    aria-describedby={formErrors.name ? "name-error" : undefined}
                  />
                </div>
              </FormField>
              
              <FormField
                id="email"
                label="Email Address"
                required
                error={formErrors.email}
              >
                <div className="flex">
                  <span className="inline-flex items-center px-3 bg-muted border-r border-input rounded-s-md">
                    <AccessibleIcon icon={Mail} label="Email" className="h-4 w-4 text-muted-foreground" />
                  </span>
                  <Input 
                    id="email"
                    name="email"
                    type="email"
                    value={formState.email}
                    onChange={handleInputChange}
                    placeholder="you@example.com"
                    className="rounded-s-none"
                    aria-required="true"
                    aria-invalid={Boolean(formErrors.email)}
                    aria-describedby={formErrors.email ? "email-error" : undefined}
                  />
                </div>
              </FormField>
              
              <FormField
                id="phone"
                label="Phone Number"
                error={formErrors.phone}
                helpText="Optional. Include country code if international."
              >
                <div className="flex">
                  <span className="inline-flex items-center px-3 bg-muted border-r border-input rounded-s-md">
                    <AccessibleIcon icon={Phone} label="Phone" className="h-4 w-4 text-muted-foreground" />
                  </span>
                  <Input 
                    id="phone"
                    name="phone"
                    type="tel"
                    value={formState.phone}
                    onChange={handleInputChange}
                    placeholder="+1 (555) 123-4567"
                    className="rounded-s-none"
                    aria-invalid={Boolean(formErrors.phone)}
                    aria-describedby={formErrors.phone ? "phone-error" : "phone-hint"}
                  />
                </div>
              </FormField>
              
              <FormField
                id="category"
                label="Inquiry Category"
                required
                error={formErrors.category}
              >
                <div className="relative">
                  <div 
                    className={`border ${formErrors.category ? 'border-red-500' : 'border-input'} rounded-md p-2 cursor-pointer`}
                    tabIndex={0}
                    role="combobox"
                    aria-controls="category-options"
                    aria-expanded="true"
                    aria-haspopup="listbox"
                    aria-label="Select an inquiry category"
                  >
                    {formState.category ? 
                      categories.find(cat => cat.id === formState.category)?.label :
                      "Select a category..."}
                  </div>
                  
                  <div 
                    id="category-options"
                    className="absolute z-10 w-full mt-1 bg-background border rounded-md shadow-lg"
                    role="listbox"
                  >
                    <KeyboardNavMenu
                      id="category-menu"
                      options={categories.map(cat => ({
                        id: cat.id,
                        label: cat.label
                      }))}
                      onSelect={handleCategorySelect}
                      initialFocusIndex={categories.findIndex(cat => cat.id === formState.category)}
                    />
                  </div>
                </div>
              </FormField>
            </div>
            
            <FormField
              id="message"
              label="Your Message"
              required
              error={formErrors.message}
              className="mt-6"
            >
              <div className="flex">
                <span className="inline-flex items-center px-3 bg-muted border-r border-input rounded-s-md">
                  <AccessibleIcon icon={Info} label="Message information" className="h-4 w-4 text-muted-foreground" />
                </span>
                <Textarea 
                  id="message"
                  name="message"
                  value={formState.message}
                  onChange={handleInputChange}
                  placeholder="Please describe your inquiry in detail..."
                  className="rounded-s-none min-h-32"
                  aria-required="true"
                  aria-invalid={Boolean(formErrors.message)}
                  aria-describedby={formErrors.message ? "message-error" : undefined}
                />
              </div>
            </FormField>
            
            <div className="mt-8 flex justify-end">
              <Button 
                type="submit" 
                className="px-6"
              >
                Submit Inquiry
              </Button>
            </div>
          </AccessibleForm>
        </div>
      </div>
    </main>
  );
} 