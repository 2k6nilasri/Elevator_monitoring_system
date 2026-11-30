"""
PDF Diagnostic Report Generator using ReportLab
Generates clean, professional, industrial-standard elevator diagnostic reports.
"""

import io
from datetime import datetime, timezone
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

def generate_diagnostic_pdf(report_data: dict) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=22,
        textColor=colors.HexColor('#0b1120')
    )
    
    subtitle_style = ParagraphStyle(
        'DocSub',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#0284c7')
    )
    
    meta_style = ParagraphStyle(
        'DocMeta',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#64748b')
    )
    
    section_heading = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=16,
        textColor=colors.HexColor('#0f172a'),
        spaceBefore=12,
        spaceAfter=6
    )
    
    body_style = ParagraphStyle(
        'BodyText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor('#334155')
    )

    bullet_style = ParagraphStyle(
        'BulletText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor('#1e293b')
    )
    
    disclaimer_style = ParagraphStyle(
        'DisclaimerText',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor('#64748b')
    )

    story = []

    # Header Bar
    story.append(Paragraph("ELEVATOR AUTONOMOUS FAULT ISOLATION SYSTEM", subtitle_style))
    story.append(Spacer(1, 4))
    story.append(Paragraph("AI-POWERED DIAGNOSTIC & ROOT CAUSE ANALYSIS REPORT", title_style))
    story.append(Spacer(1, 6))

    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    incident_id = report_data.get("incident_id", "N/A")
    elevator_id = report_data.get("elevator_id", "N/A")
    
    meta_text = f"<b>Incident ID:</b> {incident_id} &nbsp;|&nbsp; <b>Elevator:</b> {elevator_id} &nbsp;|&nbsp; <b>Generated:</b> {now_str}"
    story.append(Paragraph(meta_text, meta_style))
    story.append(Spacer(1, 8))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#0284c7'), spaceAfter=12))

    # Section 1: Executive Diagnostic Summary
    story.append(Paragraph("1. DIAGNOSTIC INFERENCE OVERVIEW", section_heading))
    
    detected_fault = report_data.get("detected_fault", "Unknown")
    subsystem = report_data.get("suspected_subsystem", "Unknown")
    severity = report_data.get("fault_severity", "Medium")
    conf = report_data.get("confidence_score", 0.90) * 100
    anomaly_status = report_data.get("anomaly_status", "Normal")
    anomaly_score = report_data.get("anomaly_score", 0.0)

    # Color badge for severity
    sev_color = colors.HexColor('#16a34a')
    if severity == "Critical":
        sev_color = colors.HexColor('#dc2626')
    elif severity == "High":
        sev_color = colors.HexColor('#ea580c')
    elif severity == "Medium":
        sev_color = colors.HexColor('#ca8a04')

    summary_table_data = [
        [Paragraph("<b>Detected Fault:</b>", body_style), Paragraph(f"<b>{detected_fault}</b>", body_style),
         Paragraph("<b>Suspected Subsystem:</b>", body_style), Paragraph(subsystem, body_style)],
        [Paragraph("<b>Fault Severity:</b>", body_style), Paragraph(f"<font color='{sev_color.hexval()}'><b>{severity}</b></font>", body_style),
         Paragraph("<b>Model Confidence:</b>", body_style), Paragraph(f"{conf:.1f}%", body_style)],
        [Paragraph("<b>Isolation Forest:</b>", body_style), Paragraph(anomaly_status, body_style),
         Paragraph("<b>Anomaly Score:</b>", body_style), Paragraph(f"{anomaly_score:.4f}", body_style)]
    ]

    summary_table = Table(summary_table_data, colWidths=[110, 160, 120, 150])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f8fafc')),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#e2e8f0')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(summary_table)
    story.append(Spacer(1, 10))

    # Section 2: Abnormal Parameters Detected
    story.append(Paragraph("2. TELEMETRY OBSERVATIONS & PHYSICAL LIMIT COMPARISON", section_heading))
    abnormal_params = report_data.get("abnormal_parameters", [])
    if abnormal_params:
        table_rows = [["Parameter", "Measured Value", "Nominal Range", "Status"]]
        for p in abnormal_params:
            table_rows.append([
                p.get("parameter", ""),
                p.get("value", ""),
                p.get("nominal_range", ""),
                p.get("status", "")
            ])

        param_table = Table(table_rows, colWidths=[150, 150, 150, 90])
        param_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0b1120')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 9),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 6),
            ('TOPPADDING', (0, 0), (-1, 0), 6),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.HexColor('#ffffff'), colors.HexColor('#f8fafc')]),
            ('FONTSIZE', (0, 1), (-1, -1), 8),
            ('LEFTPADDING', (0, 0), (-1, -1), 6),
            ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ]))
        story.append(param_table)
    else:
        story.append(Paragraph("All recorded telemetry values reside strictly within standard baseline limits.", body_style))
    story.append(Spacer(1, 10))

    # Section 3: Ranked Root Cause Hypotheses
    story.append(Paragraph("3. RANKED ROOT CAUSE HYPOTHESES (HYBRID ENGINE)", section_heading))
    causes = report_data.get("possible_root_causes", [])
    if causes:
        cause_rows = [["Rank", "Hypothesized Root Cause", "Prob %", "Technical Investigation Context"]]
        for c in causes:
            cause_rows.append([
                str(c.get("rank", "")),
                Paragraph(f"<b>{c.get('cause', '')}</b>", body_style),
                f"{c.get('probability_pct', 0.0):.1f}%",
                Paragraph(c.get("description", ""), body_style)
            ])
        cause_table = Table(cause_rows, colWidths=[35, 175, 45, 285])
        cause_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0284c7')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 9),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.HexColor('#ffffff'), colors.HexColor('#f8fafc')]),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('LEFTPADDING', (0, 0), (-1, -1), 6),
            ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ]))
        story.append(cause_table)
    story.append(Spacer(1, 10))

    # Section 4: Supporting Evidence
    story.append(Paragraph("4. SUPPORTING DIAGNOSTIC EVIDENCE", section_heading))
    evidence = report_data.get("supporting_evidence", [])
    for ev in evidence:
        story.append(Paragraph(f"• {ev}", bullet_style))
        story.append(Spacer(1, 3))
    story.append(Spacer(1, 8))

    # Section 5: Recommended Qualified Technician Actions
    story.append(Paragraph("5. RECOMMENDED ACTIONS FOR QUALIFIED PERSONNEL", section_heading))
    actions = report_data.get("recommended_actions", [])
    for idx, act in enumerate(actions, 1):
        story.append(Paragraph(f"<b>{idx}.</b> {act}", bullet_style))
        story.append(Spacer(1, 4))
    story.append(Spacer(1, 12))

    # Section 6: Safety Notice & Disclaimer
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#cbd5e1'), spaceAfter=8))
    disclaimer = report_data.get("disclaimer", "")
    story.append(Paragraph(f"<b>SAFETY & REGULATORY NOTICE:</b> {disclaimer}", disclaimer_style))

    doc.build(story)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
