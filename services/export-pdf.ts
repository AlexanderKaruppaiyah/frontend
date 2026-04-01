import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { AnalyzeResponse } from '@/types';

export async function exportAnalysisReportAsPDF(data: AnalyzeResponse) {
    const reportRoot = document.getElementById('results-report-root');
    if (!reportRoot) return;

    await new Promise(resolve => setTimeout(resolve, 250));

    const canvas = await html2canvas(reportRoot, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        scrollX: 0,
        scrollY: -window.scrollY,
        windowWidth: document.documentElement.scrollWidth,
        windowHeight: document.documentElement.scrollHeight,
        onclone: (clonedDocument) => {
            const clonedRoot = clonedDocument.getElementById('results-report-root');
            if (!clonedRoot) return;

            clonedRoot.querySelectorAll('.no-pdf').forEach(node => {
                node.remove();
            });

            clonedRoot.querySelectorAll('.animate-fade-in, .animate-fade-in-up').forEach(node => {
                const element = node as HTMLElement;
                element.style.animation = 'none';
                element.style.animationDelay = '0ms';
                element.style.opacity = '1';
                element.style.transform = 'none';
            });

            clonedRoot.querySelectorAll('.card').forEach(node => {
                const element = node as HTMLElement;
                element.style.opacity = '1';
                element.style.visibility = 'visible';
            });
        },
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const domain = new URL(data.url).hostname.replace(/\./g, '-');
    const filename = `UX-Friction-Report-${domain}-${timestamp}.pdf`;
    pdf.save(filename);
}
