"use client";

import React, { useState, memo, useCallback } from 'react';
import { Download, FileText, FileSpreadsheet, Calendar, ArrowRight } from 'lucide-react';
import { formatMoney } from '../../../../lib/utils';

// Define PriceData interface here to avoid import issues
export interface PriceData {
  date: string;
  price: number;
}

interface PriceExportProps {
  priceHistory: PriceData[];
  className?: string;
}

// Helper to format date for export filenames
const formatDateForFilename = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

// Function to generate CSV content
const generateCSV = (data: PriceData[], period: string) => {
  // Header row
  const csvContent = [['تاریخ', 'قیمت (تومان)']];
  
  // Add data rows
  data.forEach(item => {
    csvContent.push([item.date, String(item.price)]);
  });
  
  // Convert to CSV string
  return csvContent.map(row => row.join(',')).join('\n');
};

// Function to generate Excel XML content (simple format)
const generateExcel = (data: PriceData[], period: string) => {
  let content = `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <Worksheet ss:Name="قیمت طلا">
  <Table>
   <Row>
    <Cell><Data ss:Type="String">تاریخ</Data></Cell>
    <Cell><Data ss:Type="String">قیمت (تومان)</Data></Cell>
   </Row>`;
   
  // Add data rows
  data.forEach(item => {
    content += `
   <Row>
    <Cell><Data ss:Type="String">${item.date}</Data></Cell>
    <Cell><Data ss:Type="Number">${item.price}</Data></Cell>
   </Row>`;
  });
  
  content += `
  </Table>
 </Worksheet>
</Workbook>`;
  
  return content;
};

// Function to download file
const downloadFile = (content: string, filename: string, type: string) => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

function PriceExport({ priceHistory, className = '' }: PriceExportProps) {
  const [period, setPeriod] = useState<'1w' | '1m' | '3m' | '6m' | '1y' | 'all'>('1m');
  const [showExportOptions, setShowExportOptions] = useState(false);
  
  // Get data based on selected period
  const getFilteredData = useCallback(() => {
    if (period === 'all') return priceHistory;
    
    const now = new Date();
    let cutoffDate = new Date();
    
    switch (period) {
      case '1w':
        cutoffDate.setDate(now.getDate() - 7);
        break;
      case '1m':
        cutoffDate.setMonth(now.getMonth() - 1);
        break;
      case '3m':
        cutoffDate.setMonth(now.getMonth() - 3);
        break;
      case '6m':
        cutoffDate.setMonth(now.getMonth() - 6);
        break;
      case '1y':
        cutoffDate.setFullYear(now.getFullYear() - 1);
        break;
    }
    
    // Convert cutoff date to timestamp
    const cutoffTimestamp = cutoffDate.getTime();
    
    // Filter data (simplified; in reality, would need proper date parsing)
    // This is just a basic implementation, assuming data is already ordered by date
    return priceHistory.slice(-getNumberOfDays());
  }, [period, priceHistory]);
  
  // Get number of days based on period
  const getNumberOfDays = useCallback(() => {
    switch (period) {
      case '1w': return 7;
      case '1m': return 30;
      case '3m': return 90;
      case '6m': return 180;
      case '1y': return 365;
      case 'all': return priceHistory.length;
      default: return 30;
    }
  }, [period, priceHistory.length]);
  
  // Get period name for filename
  const getPeriodName = () => {
    switch (period) {
      case '1w': return 'هفتگی';
      case '1m': return 'ماهانه';
      case '3m': return 'سه_ماهه';
      case '6m': return 'شش_ماهه';
      case '1y': return 'سالانه';
      case 'all': return 'کامل';
      default: return 'ماهانه';
    }
  };
  
  // Export as CSV
  const exportCSV = useCallback(() => {
    const data = getFilteredData();
    const filename = `قیمت_طلا_${getPeriodName()}_${formatDateForFilename()}.csv`;
    const content = generateCSV(data, period);
    downloadFile(content, filename, 'text/csv;charset=utf-8');
  }, [getFilteredData, period]);
  
  // Export as Excel
  const exportExcel = useCallback(() => {
    const data = getFilteredData();
    const filename = `قیمت_طلا_${getPeriodName()}_${formatDateForFilename()}.xml`;
    const content = generateExcel(data, period);
    downloadFile(content, filename, 'application/vnd.ms-excel');
  }, [getFilteredData, period]);
  
  return (
    <div className={`bg-white border border-gray-200 rounded-lg p-4 ${className}`}>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-medium text-gray-700">دانلود تاریخچه قیمت</h3>
        
        <button
          onClick={() => setShowExportOptions(!showExportOptions)}
          className="flex items-center px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors text-sm"
        >
          <Download className="h-4 w-4 ml-2" />
          <span>دانلود اطلاعات قیمت</span>
        </button>
      </div>
      
      {showExportOptions && (
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-4">
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">بازه زمانی:</label>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
              <button
                onClick={() => setPeriod('1w')}
                className={`px-3 py-2 text-sm rounded-md flex items-center justify-center ${
                  period === '1w' ? 'bg-primary text-white' : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                هفته اخیر
              </button>
              <button
                onClick={() => setPeriod('1m')}
                className={`px-3 py-2 text-sm rounded-md flex items-center justify-center ${
                  period === '1m' ? 'bg-primary text-white' : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                ماه اخیر
              </button>
              <button
                onClick={() => setPeriod('3m')}
                className={`px-3 py-2 text-sm rounded-md flex items-center justify-center ${
                  period === '3m' ? 'bg-primary text-white' : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                ۳ ماه اخیر
              </button>
              <button
                onClick={() => setPeriod('6m')}
                className={`px-3 py-2 text-sm rounded-md flex items-center justify-center ${
                  period === '6m' ? 'bg-primary text-white' : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                ۶ ماه اخیر
              </button>
              <button
                onClick={() => setPeriod('1y')}
                className={`px-3 py-2 text-sm rounded-md flex items-center justify-center ${
                  period === '1y' ? 'bg-primary text-white' : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                سال اخیر
              </button>
              <button
                onClick={() => setPeriod('all')}
                className={`px-3 py-2 text-sm rounded-md flex items-center justify-center ${
                  period === 'all' ? 'bg-primary text-white' : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                همه
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              onClick={exportCSV}
              className="flex items-center justify-center px-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-800 hover:bg-gray-50 transition-colors"
            >
              <FileText className="h-5 w-5 ml-2 text-gray-600" />
              <span>دانلود CSV</span>
            </button>
            
            <button
              onClick={exportExcel}
              className="flex items-center justify-center px-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-800 hover:bg-gray-50 transition-colors"
            >
              <FileSpreadsheet className="h-5 w-5 ml-2 text-gray-600" />
              <span>دانلود Excel</span>
            </button>
          </div>
          
          <div className="mt-4 bg-blue-50 p-3 rounded-lg border border-blue-100 text-sm text-blue-800 flex items-start">
            <Calendar className="h-5 w-5 mr-1 mt-0.5 flex-shrink-0" />
            <p>
              اطلاعات قیمت طلا برای دوره {getPeriodName()} ({getNumberOfDays()} روز)
              {period !== 'all' && (
                <span className="flex items-center mt-1">
                  <ArrowRight className="h-3 w-3 inline mx-1" />
                  از تاریخ {priceHistory[priceHistory.length - getNumberOfDays()]?.date || ''}
                  تا {priceHistory[priceHistory.length - 1]?.date || ''}
                </span>
              )}
            </p>
          </div>
        </div>
      )}
      
      <div className="text-sm text-gray-500">
        <p>برای دریافت اطلاعات قیمت طلا در بازه‌های زمانی مختلف، روی دکمه دانلود کلیک کنید.</p>
        <p className="mt-1">اطلاعات شامل تاریخ و قیمت روزانه طلا خواهد بود.</p>
      </div>
    </div>
  );
}

export default memo(PriceExport); 