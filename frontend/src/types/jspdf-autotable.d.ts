// src/types/jspdf-autotable.d.ts
import 'jspdf';
import { jsPDF } from 'jspdf';

declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => void;
  }
}