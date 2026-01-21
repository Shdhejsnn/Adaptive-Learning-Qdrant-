import jsPDF from 'jspdf';

export async function downloadExplanationAsPDF(title, explanationElement) {
  try {
    // Extract text content from the element
    const textContent = explanationElement.innerText || explanationElement.textContent || '';
    
    // Create PDF
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const maxWidth = pageWidth - (2 * margin);
    let yPosition = margin;

    // Add title
    pdf.setFontSize(18);
    pdf.setFont(undefined, 'bold');
    const titleLines = pdf.splitTextToSize(title, maxWidth);
    pdf.text(titleLines, margin, yPosition);
    yPosition += titleLines.length * 7 + 10;

    // Add a line separator
    pdf.setLineWidth(0.5);
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 10;

    // Add explanation content
    pdf.setFontSize(11);
    pdf.setFont(undefined, 'normal');
    
    // Split text into lines that fit the page
    const lines = pdf.splitTextToSize(textContent, maxWidth);
    
    for (let i = 0; i < lines.length; i++) {
      // Check if we need a new page
      if (yPosition > pageHeight - margin) {
        pdf.addPage();
        yPosition = margin;
      }
      
      pdf.text(lines[i], margin, yPosition);
      yPosition += 6; // Line height
    }

    // Save PDF
    const fileName = title.replace(/[^a-z0-9]/gi, '_').toLowerCase().substring(0, 50) + '.pdf';
    pdf.save(fileName);
    
    return true;
  } catch (error) {
    console.error('Error generating PDF:', error);
    // Fallback: Create a simple text-based PDF
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      pdf.setFontSize(16);
      pdf.text(title, 20, 20);
      pdf.setFontSize(10);
      const text = explanationElement?.textContent || explanationElement?.innerText || 'No content available';
      const lines = pdf.splitTextToSize(text, 170);
      pdf.text(lines, 20, 30);
      pdf.save(title.replace(/[^a-z0-9]/gi, '_').toLowerCase() + '.pdf');
      return true;
    } catch (fallbackError) {
      console.error('Fallback PDF generation also failed:', fallbackError);
      throw error;
    }
  }
}
