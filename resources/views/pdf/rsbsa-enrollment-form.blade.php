@php
    $upper = static fn ($v) => strtoupper(trim((string) ($v ?? '')));
    $chk = static fn (bool $cond) => $cond
        ? '<span class="cb">X</span>'
        : '<span class="cb">&nbsp;</span>';
    $chkSm = static fn (bool $cond) => $cond
        ? '<span class="cb-sm">X</span>'
        : '<span class="cb-sm">&nbsp;</span>';

    $sex = strtolower(trim((string) ($form['sex'] ?? $farmer->sex ?? '')));
    $civil = strtolower(trim((string) ($form['civil_status'] ?? $farmer->civil_status ?? '')));
    $edu = strtolower(trim((string) ($form['highest_formal_education'] ?? $farmer->highest_formal_education ?? '')));
    $rel = strtolower(trim((string) ($form['religion'] ?? $farmer->religion ?? '')));
    $liv = strtolower(trim((string) ($form['main_livelihood'] ?? $farmer->main_livelihood_type ?? 'farmer')));

    $txType = strtolower(trim((string) ($form['transaction_code_type'] ?? 'pcn')));
    $txRaw = preg_replace('/[^A-Za-z0-9]/', '', strtoupper((string) ($form['transaction_code'] ?? '')));
    $pcnChars = $txType === 'pcn' ? str_pad(substr($txRaw, 0, 16), 16, ' ') : str_repeat(' ', 16);
    $trnChars = $txType === 'trn' ? str_pad(substr($txRaw, 0, 19), 19, ' ') : str_repeat(' ', 19);

    $dobRaw = trim((string) ($form['date_of_birth'] ?? $farmer->birthdate ?? ''));
    $dobMon = $dobRaw ? strtoupper(date('M', strtotime($dobRaw))) : '   ';
    $dobDay = $dobRaw ? date('d', strtotime($dobRaw)) : '  ';
    $dobYr  = $dobRaw ? date('Y', strtotime($dobRaw)) : '    ';

    $mobileDigits = preg_replace('/\D+/', '', (string) ($form['mobile_number'] ?? $farmer->contact_number ?? ''));
    if (strlen($mobileDigits) === 10 && str_starts_with($mobileDigits, '9')) {
        $mobileDigits = '0' . $mobileDigits;
    }
    $mobileDigits = str_pad(substr($mobileDigits, 0, 11), 11, ' ');
    if (trim($mobileDigits) === '') {
        $mobileDigits = '09' . str_repeat(' ', 9);
    }

    $ownsMobile = strtolower(trim((string) ($form['owns_mobile'] ?? 'yes')));

    $rsbsaDigits = preg_replace('/[^A-Za-z0-9]/', '', strtoupper((string) ($form['rsbsa_number'] ?? $farmer->rsbsa_number ?? '')));
    $rsbsaChars = str_pad(substr($rsbsaDigits, 0, 15), 15, ' ');

    $noMiddle = !empty($form['no_middle_name']) || trim((string) ($form['middle_name'] ?? $farmer->middle_name ?? '')) === '';
    $noExt = !empty($form['no_extension_name']) || trim((string) ($form['extension_name'] ?? $farmer->extension_name ?? '')) === '';

    $isIp = strtolower(trim((string) ($form['is_ip'] ?? ($farmer->is_ip ? 'yes' : 'no')))) === 'yes';
    $isPwd = strtolower(trim((string) ($form['is_pwd'] ?? ($farmer->is_pwd ? 'yes' : 'no')))) === 'yes';
    $is4ps = strtolower(trim((string) ($form['is_4ps'] ?? ($farmer->is_4ps_beneficiary ? 'yes' : 'no')))) === 'yes';

    $photoPath = null;
    if (!empty($farmer->picture_id)) {
        $candidate = public_path(ltrim((string) $farmer->picture_id, '/'));
        if (file_exists($candidate)) {
            $photoPath = $candidate;
        }
    }

    $logoPath = file_exists(public_path('da logo.jpg'))
        ? public_path('da logo.jpg')
        : (file_exists(public_path('da logo.png'))
            ? public_path('da logo.png')
            : public_path('agroprofiler_logo.png'));

    $rsbsaLogoPath = file_exists(public_path('rsbsa-logo.jpg'))
        ? public_path('rsbsa-logo.jpg')
        : null;

    $parcels = $form['parcels'] ?? [];
    while (count($parcels) < 3) {
        $parcels[] = [];
    }

    $mapFarmType = static function ($raw): string {
        $v = strtolower(trim((string) $raw));
        if ($v === '') return '';
        if ($v === '1' || str_contains($v, 'irrigat')) return '1';
        if ($v === '2' || str_contains($v, 'upland')) return '2';
        if ($v === '3' || str_contains($v, 'lowland')) return '3';
        if ($v === '4' || str_contains($v, 'urban')) return '4';
        if ($v === '5' || str_contains($v, 'nursery')) return '5';
        if (str_contains($v, 'n/a') || str_contains($v, 'fish')) return 'N/A';
        return strtoupper((string) $raw);
    };

    $fullNameUpper = $upper(trim(
        ($form['first_name'] ?? $farmer->first_name ?? '') . ' ' .
        ($form['middle_name'] ?? $farmer->middle_name ?? '') . ' ' .
        ($form['surname'] ?? $farmer->last_name ?? '') . ' ' .
        ($form['extension_name'] ?? $farmer->extension_name ?? '')
    ));

    $dateSigned = trim((string) ($form['date_signed'] ?? now()->format('Y-m-d')));
    $dateSignedFormatted = $dateSigned ? date('m/d/Y', strtotime($dateSigned)) : '';
@endphp
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>RSBSA Enrollment Form (01-2024) - {{ $fullNameUpper }}</title>
    <style>
        @page {
            size: 8.5in 13in;
            margin: 0.14in 0.22in 0.12in 0.22in;
        }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            padding: 0;
            font-family: Arial, Helvetica, sans-serif;
            font-size: 6.7pt;
            color: #000000;
            background: #ffffff;
            line-height: 1.2;
        }
        table { border-collapse: collapse; width: 100%; }
        .page-break { page-break-before: always; }

        .rev-tag {
            text-align: right;
            font-size: 6pt;
            font-weight: 700;
            margin-bottom: 2px;
            letter-spacing: 0.2px;
        }
        .outer-box {
            border: 1.4px solid #000000;
        }
        .black-bar {
            background: #000000;
            color: #ffffff;
            font-weight: 800;
            font-size: 8pt;
            padding: 3px 6px;
            text-transform: uppercase;
            letter-spacing: 0.3px;
        }
        .shaded-bar {
            background: #d9d9d9;
            color: #000000;
            font-weight: 800;
            font-size: 7.2pt;
            padding: 3px 6px;
            border-top: 0.8px solid #000;
            border-bottom: 0.8px solid #000;
        }
        .cell {
            border: 0.8px solid #000;
            padding: 4px 6px;
            vertical-align: top;
        }
        .b-top { border-top: 0.9px solid #000; }
        .b-bot { border-bottom: 0.9px solid #000; }
        .b-right { border-right: 0.9px solid #000; }
        .b-left { border-left: 0.9px solid #000; }

        .lbl {
            font-size: 6.8pt;
            font-weight: 800;
            text-transform: uppercase;
        }
        .sub {
            font-size: 5.4pt;
            text-transform: uppercase;
            text-align: center;
            color: #111;
        }
        .uline {
            border-bottom: 0.8px solid #000;
            min-height: 14px;
            font-size: 7.6pt;
            font-weight: 700;
            padding: 1.5px 3px 0.5px 3px;
            text-transform: uppercase;
        }
        .pill-box {
            border: 0.9px solid #000;
            border-radius: 6px;
            background: #f1f1f1;
            min-height: 17px;
            font-size: 7.2pt;
            font-weight: 700;
            padding: 2.5px 5px;
            text-transform: uppercase;
        }
        .cb {
            display: inline-block;
            width: 11px;
            height: 11px;
            border: 0.85px solid #000;
            border-radius: 1.5px;
            text-align: center;
            line-height: 10.5px;
            font-size: 8pt;
            font-weight: 800;
            vertical-align: middle;
            margin-right: 2.5px;
            background: #f1f1f1;
            color: #000;
        }
        .cb-sm {
            display: inline-block;
            width: 9px;
            height: 9px;
            border: 0.8px solid #000;
            border-radius: 1px;
            text-align: center;
            line-height: 8.5px;
            font-size: 6.8pt;
            font-weight: 800;
            vertical-align: middle;
            margin-right: 2px;
            background: #f1f1f1;
            color: #000;
        }
        .dbox {
            display: inline-block;
            width: 13.5px;
            height: 14.5px;
            border: 0.75px solid #888;
            text-align: center;
            line-height: 14px;
            font-size: 7.4pt;
            font-weight: 700;
            vertical-align: middle;
            margin-right: -0.75px;
            background: #fff;
        }
        .dbox-sm {
            display: inline-block;
            width: 12px;
            height: 13.5px;
            border: 0.7px solid #888;
            text-align: center;
            line-height: 13px;
            font-size: 7pt;
            font-weight: 700;
            vertical-align: middle;
            margin-right: -0.7px;
            background: #fff;
        }
        .dbox-xs {
            display: inline-block;
            width: 9.5px;
            height: 11px;
            border: 0.65px solid #888;
            text-align: center;
            line-height: 10.5px;
            font-size: 6pt;
            font-weight: 700;
            vertical-align: middle;
            margin-right: -0.65px;
            background: #fff;
        }
        .dash-sep {
            display: inline-block;
            width: 8px;
            text-align: center;
            font-weight: 700;
            font-size: 7.5pt;
            vertical-align: middle;
        }
        .cut-line {
            border-top: 1px dashed #555;
            margin: 8px 0 6px 0;
        }
        .not-for-sale {
            text-align: center;
            font-size: 7.5pt;
            font-weight: 800;
            letter-spacing: 0.4px;
            margin-top: 4px;
        }
        /* Page 2 parcel table */
        .parcel-tbl th {
            border: 0.85px solid #000;
            background: #d9d9d9;
            font-size: 6pt;
            font-weight: 800;
            text-align: center;
            padding: 3.5px 2px;
            vertical-align: middle;
        }
        .parcel-tbl td {
            border: 0.85px solid #000;
            padding: 2px 3.5px;
            vertical-align: top;
        }
        .intercrop-row {
            background: #d9d9d9;
            font-size: 5.9pt;
            font-weight: 800;
            font-style: italic;
            padding: 2px 5px !important;
        }
        .legend-box {
            background: #e5e5e5;
            border-top: 0.85px solid #000;
            border-bottom: 0.85px solid #000;
            font-size: 5.3pt;
            line-height: 1.2;
        }
        .legend-box td {
            border-right: 0.85px solid #000;
            padding: 3px 5px;
            vertical-align: top;
        }
        .legend-box td:last-child { border-right: none; }
        .sig-cell {
            text-align: center;
            vertical-align: bottom;
            padding: 2px 4px;
        }
        .sig-line {
            border-bottom: 0.8px solid #000;
            height: 20px;
            font-size: 6.5pt;
            font-weight: 700;
            text-transform: uppercase;
            padding-top: 8px;
        }
    </style>
</head>
<body>

{{-- ════════════════════════════════════════════════════════════════════════
     PAGE 1: RSBSA ENROLLMENT FORM (REVISED VERSION: 01-2024)
════════════════════════════════════════════════════════════════════════ --}}
<div class="rev-tag">REVISED VERSION: 01-2024</div>

<div class="outer-box">
    {{-- 1. HEADER & 2x2 PICTURE --}}
    <table>
        <tr>
            <td style="width: 75%; padding: 5px 7px 4px 7px; vertical-align: top;">
                <table>
                    <tr>
                        <td style="width: 108px; vertical-align: middle; padding-right: 6px; white-space: nowrap;">
                            @if (file_exists($logoPath))
                                <img src="{{ $logoPath }}" alt="DA Logo" style="width: 50px; height: 50px; vertical-align: middle;">
                            @endif
                            @if ($rsbsaLogoPath && file_exists($rsbsaLogoPath))
                                <img src="{{ $rsbsaLogoPath }}" alt="RSBSA Logo" style="width: 50px; height: 50px; vertical-align: middle; margin-left: 2px;">
                            @endif
                        </td>
                        <td style="vertical-align: middle;">
                            <div style="font-size: 9pt; font-weight: 600; letter-spacing: 0.3px;">
                                REGISTRY SYSTEM FOR BASIC SECTORS IN AGRICULTURE
                            </div>
                            <div style="font-size: 18pt; font-weight: 800; line-height: 1.05; margin-top: 1px;">
                                RSBSA Enrollment Form
                            </div>
                        </td>
                    </tr>
                </table>

                <div style="margin-top: 5px;">
                    <div class="lbl" style="margin-bottom: 2px;">TRANSACTION CODE:</div>
                    <table>
                        <tr>
                            <td style="width: 78px; font-size: 5.8pt; font-weight: 700; vertical-align: middle; line-height: 1.1;">
                                With PhilID/<br>ePhilID? PCN:
                            </td>
                            <td style="vertical-align: middle; padding-bottom: 2px;">
                                @for ($i = 0; $i < 16; $i++)
                                    @if ($i > 0 && $i % 4 === 0)<span class="dash-sep">-</span>@endif<span class="dbox">{{ $pcnChars[$i] === ' ' ? "\u{00A0}" : $pcnChars[$i] }}</span>
                                @endfor
                            </td>
                        </tr>
                        <tr>
                            <td style="font-size: 5.8pt; font-weight: 700; vertical-align: middle; line-height: 1.1; padding-top: 2px;">
                                No PhilID/<br>ePhilID? TRN:
                            </td>
                            <td style="vertical-align: middle; padding-top: 2px;">
                                @for ($i = 0; $i < 19; $i++)
                                    <span class="dbox-sm">{{ $trnChars[$i] === ' ' ? "\u{00A0}" : $trnChars[$i] }}</span>
                                @endfor
                            </td>
                        </tr>
                    </table>
                </div>
            </td>
            <td style="width: 25%; background: #efefef; border-left: 0.8px solid #ccc; text-align: center; vertical-align: middle; padding: 6px;">
                @if ($photoPath)
                    <img src="{{ $photoPath }}" alt="2x2 Photo" style="width: 98px; height: 98px; object-fit: cover; border: 0.8px solid #000;">
                @else
                    <div style="font-size: 8.5pt; font-weight: 800; letter-spacing: 0.3px; margin-bottom: 18px;">
                        2x2<br>PICTURE
                    </div>
                    <div style="font-size: 6.5pt; font-weight: 600; color: #222; line-height: 1.25;">
                        PHOTO TAKEN<br>WITHIN 6 MONTHS
                    </div>
                @endif
            </td>
        </tr>
    </table>

    {{-- INSTRUCTIONS --}}
    <div style="padding: 2.5px 6px; font-size: 5.5pt; border-top: 0.5px solid #ccc;">
        <strong>INSTRUCTIONS (PANUTO):</strong> Write in <strong>CAPITAL LETTERS</strong>. Put <strong>X</strong> on the box of your answer.
        (Magsulat gamit ang <strong>MALALAKING LETRA</strong>. Lagyan ng <strong>X</strong> ang kahon ng iyong sagot.)
    </div>

    {{-- PART 1: PERSONAL INFORMATION --}}
    <div class="black-bar">PART 1: PERSONAL INFORMATION</div>

    {{-- NAME & SEX --}}
    <div style="padding: 4px 6px 3px 6px;">
        <table>
            <tr>
                <td style="width: 49%; padding-right: 8px;">
                    <div class="uline">{{ $upper($form['surname'] ?? $farmer->last_name ?? '') }}</div>
                    <div class="sub"><strong>SURNAME</strong> (APELYIDO)</div>
                </td>
                <td style="width: 51%; padding-left: 8px;">
                    <div class="uline">{{ $upper($form['first_name'] ?? $farmer->first_name ?? '') }}</div>
                    <div class="sub"><strong>FIRST NAME</strong> (PANGALAN)</div>
                </td>
            </tr>
        </table>

        <table style="margin-top: 3px;">
            <tr>
                <td style="width: 46%; padding-right: 6px; vertical-align: top;">
                    <div class="uline">{{ $noMiddle ? '' : $upper($form['middle_name'] ?? $farmer->middle_name ?? '') }}</div>
                    <div class="sub"><strong>MIDDLE NAME</strong> (GITNANG PANGALAN)</div>
                    <div style="text-align: center; font-size: 5.4pt; margin-top: 1px;">
                        {!! $chkSm($noMiddle) !!} <em>No Middle Name (Legal na walang gitnang pangalan)</em>
                    </div>
                </td>
                <td style="width: 20%; padding: 0 6px; vertical-align: top;">
                    <div class="uline">{{ $noExt ? '' : $upper($form['extension_name'] ?? $farmer->extension_name ?? '') }}</div>
                    <div class="sub"><strong>EXTENSION NAME</strong></div>
                    <div style="text-align: center; font-size: 5.4pt; margin-top: 1px;">
                        {!! $chkSm($noExt) !!} <em>No Extension Name</em>
                    </div>
                </td>
                <td style="width: 34%; vertical-align: bottom; padding-left: 4px;">
                    <table style="border: 0.8px solid #000;">
                        <tr>
                            <td style="padding: 3px 5px; font-size: 5.8pt; vertical-align: middle;">
                                <strong>SEX</strong> (KASARIAN):
                                &nbsp;{!! $chk($sex === 'male' || $sex === 'm') !!} <strong>Male</strong> <span style="font-size: 5pt;">(Lalaki)</span>
                                &nbsp;{!! $chk($sex === 'female' || $sex === 'f') !!} <strong>Female</strong> <span style="font-size: 5pt;">(Babae)</span>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </div>

    {{-- PERMANENT ADDRESS --}}
    <div class="b-top" style="padding: 4px 6px 3px 6px;">
        <table>
            <tr>
                <td style="width: 21%; vertical-align: middle; padding-right: 4px;">
                    <div class="lbl">PERMANENT ADDRESS</div>
                    <div style="font-size: 5.2pt;">(PERMANENTENG TIRAHAN)</div>
                </td>
                <td style="width: 22%; padding-right: 4px;">
                    <div class="pill-box">{{ $upper($form['house_lot_purok'] ?? $farmer->house_lot_bldg_no_purok ?? '') }}</div>
                    <div class="sub">HOUSE/LOT/BLDG NO./PUROK</div>
                </td>
                <td style="width: 29%; padding-right: 4px;">
                    <div class="pill-box">{{ $upper($form['street_sitio_subdivision'] ?? $farmer->street_sitio_subdv ?? '') }}</div>
                    <div class="sub">STREET/SITIO/SUBDIVISION</div>
                </td>
                <td style="width: 28%;">
                    <div class="pill-box">{{ $upper($form['barangay'] ?? $farmer->barangay ?? '') }}</div>
                    <div class="sub">BARANGAY</div>
                </td>
            </tr>
        </table>
        <table style="margin-top: 3px;">
            <tr>
                <td style="width: 34%; padding-right: 4px;">
                    <div class="pill-box">{{ $upper($form['municipality_city'] ?? $farmer->municipality_city ?? '') }}</div>
                    <div class="sub">CITY/MUNICIPALITY</div>
                </td>
                <td style="width: 36%; padding-right: 4px;">
                    <div class="pill-box">{{ $upper($form['province'] ?? $farmer->province ?? '') }}</div>
                    <div class="sub">PROVINCE</div>
                </td>
                <td style="width: 30%;">
                    <div class="pill-box">{{ $upper($form['region'] ?? $farmer->region ?? '') }}</div>
                    <div class="sub">REGION</div>
                </td>
            </tr>
        </table>
    </div>

    {{-- PROVINCIAL ADDRESS (IF NCR) --}}
    <div class="b-top" style="padding: 3px 6px 3px 6px;">
        <div style="font-size: 6.2pt; font-weight: 800; margin-bottom: 3px;">
            Answer only if declared permanent address is in NCR (Sagutan lamang kung ang permanenteng tirahan ay sa NCR).
        </div>
        <table>
            <tr>
                <td style="width: 21%; vertical-align: middle; padding-right: 4px;">
                    <div class="lbl">PROVINCIAL ADDRESS</div>
                    <div style="font-size: 5.2pt;">(TIRAHAN SA LABAS NG NCR)</div>
                </td>
                <td style="width: 22%; padding-right: 4px;">
                    <div class="pill-box">{{ $upper($form['prov_house_lot_purok'] ?? '') }}</div>
                    <div class="sub">HOUSE/LOT/BLDG NO./PUROK</div>
                </td>
                <td style="width: 29%; padding-right: 4px;">
                    <div class="pill-box">{{ $upper($form['prov_street_sitio_subdivision'] ?? '') }}</div>
                    <div class="sub">STREET/SITIO/SUBDIVISION</div>
                </td>
                <td style="width: 28%;">
                    <div class="pill-box">{{ $upper($form['prov_barangay'] ?? '') }}</div>
                    <div class="sub">BARANGAY</div>
                </td>
            </tr>
        </table>
        <table style="margin-top: 3px;">
            <tr>
                <td style="width: 34%; padding-right: 4px;">
                    <div class="pill-box">{{ $upper($form['prov_municipality_city'] ?? '') }}</div>
                    <div class="sub">CITY/MUNICIPALITY</div>
                </td>
                <td style="width: 36%; padding-right: 4px;">
                    <div class="pill-box">{{ $upper($form['prov_province'] ?? '') }}</div>
                    <div class="sub">PROVINCE</div>
                </td>
                <td style="width: 30%;">
                    <div class="pill-box">{{ $upper($form['prov_region'] ?? '') }}</div>
                    <div class="sub">REGION</div>
                </td>
            </tr>
        </table>
    </div>

    {{-- DATE OF BIRTH / PLACE OF BIRTH / MOTHER'S MAIDEN NAME  |  MOBILE NUMBER --}}
    <table class="b-top">
        <tr>
            {{-- LEFT 55% --}}
            <td style="width: 55%; padding: 4px 6px; border-right: 0.8px solid #000; vertical-align: top;">
                <table>
                    <tr>
                        <td style="width: 50%; vertical-align: top; padding-right: 5px;">
                            <div class="lbl">DATE OF BIRTH</div>
                            <div style="font-size: 5pt; margin-bottom: 3px;">(PETSA NG KAPANGANAKAN)</div>
                            <div>
                                <span class="dbox-sm">{{ $dobMon[0] === ' ' ? "\u{00A0}" : $dobMon[0] }}</span><span class="dbox-sm">{{ $dobMon[1] === ' ' ? "\u{00A0}" : $dobMon[1] }}</span><span class="dbox-sm">{{ $dobMon[2] === ' ' ? "\u{00A0}" : $dobMon[2] }}</span><span class="dash-sep">-</span><span class="dbox-sm">{{ $dobDay[0] === ' ' ? "\u{00A0}" : $dobDay[0] }}</span><span class="dbox-sm">{{ $dobDay[1] === ' ' ? "\u{00A0}" : $dobDay[1] }}</span><span class="dash-sep">-</span><span class="dbox-sm">{{ $dobYr[0] === ' ' ? "\u{00A0}" : $dobYr[0] }}</span><span class="dbox-sm">{{ $dobYr[1] === ' ' ? "\u{00A0}" : $dobYr[1] }}</span><span class="dbox-sm">{{ $dobYr[2] === ' ' ? "\u{00A0}" : $dobYr[2] }}</span><span class="dbox-sm">{{ $dobYr[3] === ' ' ? "\u{00A0}" : $dobYr[3] }}</span>
                            </div>
                            <div style="font-size: 4.6pt; letter-spacing: 2.2px; margin-top: 1px;">M O N &nbsp; D D &nbsp; Y Y Y Y</div>
                        </td>
                        <td style="width: 50%; vertical-align: top;">
                            <div class="lbl">PLACE OF BIRTH</div>
                            <div style="font-size: 5pt; margin-bottom: 1px;">(LUGAR NG KAPANGANAKAN)</div>
                            <div class="uline">{{ $upper($form['place_of_birth_city'] ?? $farmer->place_of_birth_municipality ?? '') }}</div>
                            <div class="sub">CITY / MUNICIPALITY</div>
                            <div class="uline" style="margin-top: 2px;">{{ $upper($form['place_of_birth_province'] ?? $farmer->place_of_birth_province ?? '') }}</div>
                            <div class="sub">PROVINCE/STATE, COUNTRY</div>
                        </td>
                    </tr>
                </table>

                <div style="margin-top: 4px;">
                    <div class="lbl">MOTHER'S MAIDEN NAME <span style="font-weight: 400;">(PANGALAN NG INA SA PAGKADALAGA)</span></div>
                    <table style="margin-top: 2px;">
                        <tr>
                            <td style="width: 28%; padding-right: 3px;">
                                <div class="uline">{{ $upper($form['mothers_maiden_first'] ?? '') }}</div>
                                <div class="sub">FIRST NAME</div>
                            </td>
                            <td style="width: 26%; padding-right: 3px;">
                                <div class="uline">{{ $upper($form['mothers_maiden_middle'] ?? '') }}</div>
                                <div class="sub">MIDDLE NAME</div>
                            </td>
                            <td style="width: 30%; padding-right: 3px;">
                                <div class="uline">{{ $upper($form['mothers_maiden_surname'] ?? '') }}</div>
                                <div class="sub">SURNAME</div>
                            </td>
                            <td style="width: 16%;">
                                <div class="uline">{{ $upper($form['mothers_maiden_ext'] ?? '') }}</div>
                                <div class="sub">EXT NAME</div>
                            </td>
                        </tr>
                    </table>
                </div>
            </td>

            {{-- RIGHT 45% --}}
            <td style="width: 45%; padding: 4px 6px; vertical-align: top;">
                <div class="lbl" style="margin-bottom: 3px;">MOBILE NUMBER</div>
                <div>
                    @for ($i = 0; $i < 11; $i++)
                        <span class="dbox">{{ $mobileDigits[$i] === ' ' ? "\u{00A0}" : $mobileDigits[$i] }}</span>
                    @endfor
                </div>
                <div style="margin-top: 5px; font-size: 5.6pt; line-height: 1.3;">
                    <strong>DO YOU OWN THE MOBILE NUMBER WRITTEN ABOVE?</strong><br>
                    <em>(Ikaw ba ang nagmamay-ari ng numero sa itaas?)</em>
                    &nbsp;{!! $chk($ownsMobile === 'yes') !!} <strong>Yes</strong>
                    &nbsp;{!! $chk($ownsMobile === 'no') !!} <strong>No</strong>
                </div>
                <div style="margin-top: 4px; font-size: 5.5pt;">
                    <strong>If No</strong>, write the Full Name of the owner of the mobile number:
                </div>
                <div class="uline" style="margin-top: 4px;">{{ $ownsMobile === 'no' ? $upper($form['mobile_owner_name'] ?? '') : '' }}</div>
                <table style="margin-top: 1px;">
                    <tr>
                        <td class="sub" style="width: 28%;">FIRST NAME</td>
                        <td class="sub" style="width: 26%;">MIDDLE NAME</td>
                        <td class="sub" style="width: 28%;">SURNAME</td>
                        <td class="sub" style="width: 18%;">EXT NAME</td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    {{-- CIVIL STATUS / RSBSA / RELIGION  |  EDUCATION / VALID ID --}}
    <table class="b-top">
        <tr>
            {{-- LEFT 55% --}}
            <td style="width: 55%; border-right: 0.8px solid #000; vertical-align: top; padding: 0;">
                <div style="padding: 4px 6px;">
                    <div style="font-size: 5.8pt; margin-bottom: 3px;">
                        <strong>CIVIL STATUS</strong> (Katayuang sibil)
                    </div>
                    <table>
                        <tr>
                            <td style="width: 48%; padding-bottom: 3px;">{!! $chk($civil === 'single') !!} <strong>Single</strong> (Walang asawa)</td>
                            <td style="width: 52%; padding-bottom: 3px;">{!! $chk(str_contains($civil, 'widow')) !!} <strong>Widow/er</strong> (Balo)</td>
                        </tr>
                        <tr>
                            <td>{!! $chk($civil === 'married') !!} <strong>Married</strong> (Kasal)</td>
                            <td>{!! $chk(str_contains($civil, 'separat')) !!} <strong>Legally Separated</strong> (Hiwalay)</td>
                        </tr>
                    </table>

                    <div style="font-size: 5.6pt; font-weight: 700; margin-top: 4px;">Name of spouse if married:</div>
                    <table style="margin-top: 2px;">
                        <tr>
                            <td style="width: 28%; padding-right: 3px;">
                                <div class="uline">{{ $upper($form['spouse_first'] ?? $farmer->spouse_first_name ?? '') }}</div>
                                <div class="sub">FIRST NAME</div>
                            </td>
                            <td style="width: 26%; padding-right: 3px;">
                                <div class="uline">{{ $upper($form['spouse_middle'] ?? $farmer->spouse_middle_name ?? '') }}</div>
                                <div class="sub">MIDDLE NAME</div>
                            </td>
                            <td style="width: 30%; padding-right: 3px;">
                                <div class="uline">{{ $upper($form['spouse_surname'] ?? $farmer->spouse_surname ?? '') }}</div>
                                <div class="sub">SURNAME</div>
                            </td>
                            <td style="width: 16%;">
                                <div class="uline">{{ $upper($form['spouse_ext'] ?? $farmer->spouse_extension_name ?? '') }}</div>
                                <div class="sub">EXT NAME</div>
                            </td>
                        </tr>
                    </table>

                    <table style="margin-top: 5px;">
                        <tr>
                            <td style="width: 26%; font-size: 5pt; line-height: 1.1; vertical-align: middle;">
                                <strong>RSBSA Number</strong><br>(system-generated)<br>if registered:
                            </td>
                            <td style="vertical-align: middle;">
                                <span class="dbox-sm">{{ $rsbsaChars[0] === ' ' ? "\u{00A0}" : $rsbsaChars[0] }}</span><span class="dbox-sm">{{ $rsbsaChars[1] === ' ' ? "\u{00A0}" : $rsbsaChars[1] }}</span><span class="dash-sep">-</span><span class="dbox-sm">{{ $rsbsaChars[2] === ' ' ? "\u{00A0}" : $rsbsaChars[2] }}</span><span class="dbox-sm">{{ $rsbsaChars[3] === ' ' ? "\u{00A0}" : $rsbsaChars[3] }}</span><span class="dash-sep">-</span><span class="dbox-sm">{{ $rsbsaChars[4] === ' ' ? "\u{00A0}" : $rsbsaChars[4] }}</span><span class="dbox-sm">{{ $rsbsaChars[5] === ' ' ? "\u{00A0}" : $rsbsaChars[5] }}</span><span class="dash-sep">-</span><span class="dbox-sm">{{ $rsbsaChars[6] === ' ' ? "\u{00A0}" : $rsbsaChars[6] }}</span><span class="dbox-sm">{{ $rsbsaChars[7] === ' ' ? "\u{00A0}" : $rsbsaChars[7] }}</span><span class="dbox-sm">{{ $rsbsaChars[8] === ' ' ? "\u{00A0}" : $rsbsaChars[8] }}</span><span class="dash-sep">-</span><span class="dbox-sm">{{ $rsbsaChars[9] === ' ' ? "\u{00A0}" : $rsbsaChars[9] }}</span><span class="dbox-sm">{{ $rsbsaChars[10] === ' ' ? "\u{00A0}" : $rsbsaChars[10] }}</span><span class="dbox-sm">{{ $rsbsaChars[11] === ' ' ? "\u{00A0}" : $rsbsaChars[11] }}</span><span class="dbox-sm">{{ $rsbsaChars[12] === ' ' ? "\u{00A0}" : $rsbsaChars[12] }}</span><span class="dbox-sm">{{ $rsbsaChars[13] === ' ' ? "\u{00A0}" : $rsbsaChars[13] }}</span><span class="dbox-sm">{{ $rsbsaChars[14] === ' ' ? "\u{00A0}" : $rsbsaChars[14] }}</span>
                            </td>
                        </tr>
                    </table>
                </div>

                <div class="b-top" style="padding: 4px 6px;">
                    <div style="font-size: 5.8pt; margin-bottom: 3px;"><strong>RELIGION</strong> (Relihiyon)</div>
                    <div>
                        {!! $chk(str_contains($rel, 'christ') || str_contains($rel, 'catholic')) !!} <strong>Christianity</strong>
                        &nbsp;&nbsp;&nbsp;{!! $chk(str_contains($rel, 'islam') || str_contains($rel, 'muslim')) !!} <strong>Islam</strong>
                        &nbsp;&nbsp;&nbsp;{!! $chk($rel !== '' && !str_contains($rel, 'christ') && !str_contains($rel, 'catholic') && !str_contains($rel, 'islam') && !str_contains($rel, 'muslim') && $rel !== 'none') !!} <strong>Others</strong>
                        &nbsp;&nbsp;&nbsp;{!! $chk($rel === 'none') !!} <strong>None</strong>
                    </div>
                </div>
            </td>

            {{-- RIGHT 45% --}}
            <td style="width: 45%; vertical-align: top; padding: 0;">
                <div style="padding: 4px 6px;">
                    <div class="lbl">HIGHEST FORMAL EDUCATION</div>
                    <div style="font-size: 5pt; margin-bottom: 3px;">(PINAKAMATAAS NA ANTAS NG PINAG-ARALAN)</div>
                    <table style="font-size: 5.7pt;">
                        <tr>
                            <td style="width: 50%; padding-bottom: 2px;">{!! $chk(str_contains($edu, 'pre')) !!} Pre-school</td>
                            <td style="width: 50%; padding-bottom: 2px;">{!! $chk(str_contains($edu, 'senior')) !!} Senior High School (K-12)</td>
                        </tr>
                        <tr>
                            <td style="padding-bottom: 2px;">{!! $chk(str_contains($edu, 'elem')) !!} Elementary</td>
                            <td style="padding-bottom: 2px;">{!! $chk($edu === 'college' || str_contains($edu, 'college')) !!} College</td>
                        </tr>
                        <tr>
                            <td style="padding-bottom: 2px;">{!! $chk(str_contains($edu, 'non k-12') || $edu === 'high school') !!} High School (non K-12)</td>
                            <td style="padding-bottom: 2px;">{!! $chk(str_contains($edu, 'post')) !!} Post-graduate</td>
                        </tr>
                        <tr>
                            <td>{!! $chk(str_contains($edu, 'junior')) !!} Junior High School (K-12)</td>
                            <td>
                                {!! $chk(str_contains($edu, 'voc')) !!} Vocational
                                &nbsp;{!! $chk($edu === 'none') !!} None
                            </td>
                        </tr>
                    </table>
                </div>

                <div class="b-top" style="padding: 4px 6px;">
                    <div class="lbl">SUBMITTED VALID PROOF OF IDENTITY</div>
                    <div style="font-size: 5pt; margin-bottom: 3px;">(ISINUMITENG KATIBAYAN NG PAGKATAO)</div>
                    <table>
                        <tr>
                            <td style="width: 36%; font-size: 5.6pt; font-weight: 700; vertical-align: bottom;">ID/Document Type:</td>
                            <td><div class="uline">{{ $upper($form['valid_id_type'] ?? $farmer->government_id_type ?? '') }}</div></td>
                        </tr>
                    </table>
                    <div style="font-size: 5pt; font-style: italic; margin: 1.5px 0 3px 0;">
                        Refer to the list at the back (Tingnan ang listahan sa likod)
                    </div>
                    <table>
                        <tr>
                            <td style="width: 40%; font-size: 5.6pt; font-weight: 700; vertical-align: bottom;">ID/Document Number:</td>
                            <td><div class="uline">{{ $upper($form['valid_id_number'] ?? $farmer->government_id_number ?? '') }}</div></td>
                        </tr>
                    </table>
                </div>
            </td>
        </tr>
    </table>

    {{-- IP / PWD / 4Ps --}}
    <table class="b-top">
        <tr>
            <td style="width: 55%; padding: 3.5px 6px; border-right: 0.8px solid #000; vertical-align: top;">
                <div style="font-size: 5.5pt; font-weight: 800; margin-bottom: 3px;">
                    PART OF INDIGENOUS CULTURAL COMMUNITY (ICC) / INDIGENOUS PEOPLES (IPs)
                </div>
                <div>
                    {!! $chk($isIp) !!} Yes &nbsp;&nbsp;{!! $chk(!$isIp) !!} No &nbsp;&nbsp;
                    <strong>If Yes, name of ICC/IP:</strong>
                    <span style="display: inline-block; border-bottom: 0.7px solid #000; min-width: 115px; font-weight: 700; padding: 0 3px;">
                        {{ $isIp ? $upper($form['ip_group'] ?? $farmer->ip_specify ?? '') : '' }}
                    </span>
                </div>
            </td>
            <td style="width: 22%; padding: 3.5px 5px; border-right: 0.8px solid #000; vertical-align: top;">
                <div style="font-size: 5.5pt; font-weight: 800; margin-bottom: 3px;">PERSON WITH DISABILITY (PWD)</div>
                <div>{!! $chk($isPwd) !!} Yes &nbsp;&nbsp;{!! $chk(!$isPwd) !!} No</div>
            </td>
            <td style="width: 23%; padding: 3.5px 5px; vertical-align: top;">
                <div style="font-size: 5.5pt; font-weight: 800;">4Ps BENEFICIARY</div>
                <div style="font-size: 4.5pt; margin-bottom: 2px;">(DSWD Pantawid Pamilyang Pilipino Program)</div>
                <div>{!! $chkSm($is4ps) !!} Yes &nbsp;&nbsp;{!! $chkSm(!$is4ps) !!} No</div>
            </td>
        </tr>
    </table>

    {{-- MEMBERSHIP IN FCA/IA/ORGANIZATION --}}
    <div class="b-top" style="padding: 3.5px 6px 4px 6px;">
        <div style="font-size: 5.6pt; font-weight: 800; margin-bottom: 3px;">
            MEMBERSHIP IN FARMERS or IRRIGATORS ASSOCIATION / COOPERATIVE / ORGANIZATION: FCA/IA/Organization Names:
        </div>
        <table>
            <tr>
                <td style="width: 33.3%; padding-right: 4px;">
                    <div class="pill-box">1 &nbsp; {{ $upper($form['org_1'] ?? '') }}</div>
                </td>
                <td style="width: 33.3%; padding-right: 4px;">
                    <div class="pill-box">2 &nbsp; {{ $upper($form['org_2'] ?? '') }}</div>
                </td>
                <td style="width: 33.3%;">
                    <div class="pill-box">3 &nbsp; {{ $upper($form['org_3'] ?? '') }}</div>
                </td>
            </tr>
        </table>
    </div>

    {{-- PART 2: LIVELIHOOD PROFILE --}}
    <div class="black-bar">PART 2: LIVELIHOOD PROFILE</div>
    <div style="padding: 5px 6px 6px 6px;">
        <table>
            <tr>
                <td style="width: 24%; vertical-align: top; padding-right: 6px;">
                    <div style="font-weight: 800; font-size: 6.2pt; margin-bottom: 2px;">
                        {!! $chk($liv === 'farmer') !!} FARMER (MAGSASAKA)
                    </div>
                    <div style="font-size: 5.2pt; font-style: italic; line-height: 1.2;">
                        If you are a FARMER, proceed to PART 3 (Kung ikaw ay MAGSASAKA, sagutan ang PART 3).
                    </div>
                </td>
                <td style="width: 58%; vertical-align: top; padding: 0 6px;">
                    <div style="font-weight: 800; font-size: 6.2pt; margin-bottom: 2px;">
                        {!! $chk(str_contains($liv, 'worker')) !!} FARM WORKER (MANGGAGAWA SA SAKAHAN)
                        &nbsp;&nbsp;&nbsp;{!! $chk(str_contains($liv, 'fisher')) !!} FISHER (MANGINGISDA)
                    </div>
                    <div style="font-size: 5.2pt; font-style: italic; line-height: 1.2;">
                        If you are a FARM WORKER or FISHER, kindly request a CERTIFICATION AS FARM WORKER/FISHER from the City/Municipal Agriculture Office (Mag-request ng SERTIPIKASYON BILANG MANGGAGAWA SA SAKAHAN / MANGINGISDA mula sa City/Municipal Agriculture Office).
                    </div>
                </td>
                <td style="width: 18%; vertical-align: top; padding-left: 4px;">
                    <div style="font-weight: 800; font-size: 6.2pt; margin-bottom: 2px;">
                        {!! $chk(str_contains($liv, 'youth')) !!} AGRI-YOUTH
                    </div>
                    <div style="font-size: 5.2pt; font-style: italic; line-height: 1.2;">
                        If you are an AGRI-YOUTH proceed to PART 4 (Kung ikaw ay AGRI-YOUTH, sagutan ang PART 4).
                    </div>
                </td>
            </tr>
        </table>
    </div>

    {{-- CLIENT'S COPY STUB --}}
    <div class="cut-line"></div>
    <div style="padding: 3px 6px 5px 6px;">
        <table>
            <tr>
                <td style="width: 58%; vertical-align: top; padding-right: 8px;">
                    <table>
                        <tr>
                            <td style="width: 74px; vertical-align: middle; white-space: nowrap;">
                                @if (file_exists($logoPath))
                                    <img src="{{ $logoPath }}" alt="DA Logo" style="width: 34px; height: 34px; vertical-align: middle;">
                                @endif
                                @if ($rsbsaLogoPath && file_exists($rsbsaLogoPath))
                                    <img src="{{ $rsbsaLogoPath }}" alt="RSBSA Logo" style="width: 34px; height: 34px; vertical-align: middle; margin-left: 2px;">
                                @endif
                            </td>
                            <td style="vertical-align: middle;">
                                <div style="font-size: 6.2pt; font-weight: 600;">REGISTRY SYSTEM FOR BASIC SECTORS IN AGRICULTURE</div>
                                <div style="font-size: 9.5pt; font-weight: 800;">RSBSA Enrollment Stub: Client's Copy</div>
                            </td>
                        </tr>
                    </table>

                    <table style="margin-top: 6px;">
                        <tr>
                            <td style="width: 28%; font-size: 5.8pt; font-weight: 800; vertical-align: bottom;">NAME OF ENROLLEE:</td>
                            <td>
                                <div class="uline">{{ $fullNameUpper }}</div>
                                <table>
                                    <tr>
                                        <td class="sub" style="width: 28%;">FIRST NAME</td>
                                        <td class="sub" style="width: 24%;">MIDDLE NAME</td>
                                        <td class="sub" style="width: 30%;">SURNAME</td>
                                        <td class="sub" style="width: 18%;">EXT NAME</td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                    </table>

                    <table style="margin-top: 4px;">
                        <tr>
                            <td style="width: 32%; font-size: 5.4pt; font-weight: 800; line-height: 1.1; vertical-align: bottom;">
                                TRANSACTION CODE<br>(SYSTEM-GENERATED):
                            </td>
                            <td><div class="uline">{{ $upper($form['transaction_code'] ?? $farmer->lfid ?? '') }}</div></td>
                        </tr>
                    </table>
                </td>

                <td style="width: 42%; vertical-align: middle;">
                    <table>
                        <tr>
                            <td style="width: 68%; padding-right: 6px; vertical-align: middle;">
                                <div style="border: 0.8px solid #000; border-radius: 6px; background: #f2f2f2; padding: 5px 6px; font-size: 5.6pt; line-height: 1.25;">
                                    Gamitin ang RSBSA Finder upang malaman kung ikaw ay matagumpay nang naka-rehistro sa RSBSA. Gamit ang Internet, puntahan ang website:
                                    <div style="text-align: center; font-weight: 800; font-size: 6.2pt; margin: 3px 0;">finder-rsbsa.da.gov.ph</div>
                                    Maaari ring i-scan ang QR code sa kanan.
                                </div>
                            </td>
                            <td style="width: 32%; text-align: center; vertical-align: middle;">
                                @php
                                    $qrSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 21 21"><rect width="21" height="21" fill="#ffffff"/><path d="M1,1 h6 v6 h-6 z M2,2 v4 h4 v-4 z M3,3 h2 v2 h-2 z M14,1 h6 v6 h-6 z M15,2 v4 h4 v-4 z M16,3 h2 v2 h-2 z M1,14 h6 v6 h-6 z M2,15 v4 h4 v-4 z M3,16 h2 v2 h-2 z M9,1 h2 v2 h-2 z M9,5 h2 v4 h-2 z M1,9 h4 v2 h-4 z M7,9 h6 v2 h-6 z M15,9 h5 v2 h-5 z M9,13 h3 v3 h-3 z M14,13 h2 v2 h-2 z M18,13 h2 v4 h-2 z M10,18 h4 v2 h-4 z M16,17 h4 v3 h-4 z" fill="#000000"/></svg>';
                                    $qrDataUri = 'data:image/svg+xml;base64,' . base64_encode($qrSvg);
                                @endphp
                                <div style="border: 0.9px solid #000; padding: 3px; display: inline-block; background: #fff;">
                                    <img src="{{ $qrDataUri }}" alt="RSBSA Finder QR" style="width: 58px; height: 58px; display: block;">
                                </div>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </div>
</div>
<div class="not-for-sale">THIS OFFICIAL RSBSA ENROLLMENT FORM IS NOT FOR SALE</div>

{{-- ════════════════════════════════════════════════════════════════════════
     PAGE 2: PART 3 (FARM PARCEL INFORMATION) & PART 4 (CONSENT & PRIVACY)
════════════════════════════════════════════════════════════════════════ --}}
<div class="page-break"></div>

<table style="margin-bottom: 5px;">
    <tr>
        <td style="width: 82px; vertical-align: middle; white-space: nowrap;">
            @if (file_exists($logoPath))
                <img src="{{ $logoPath }}" alt="DA Logo" style="width: 38px; height: 38px; vertical-align: middle;">
            @endif
            @if ($rsbsaLogoPath && file_exists($rsbsaLogoPath))
                <img src="{{ $rsbsaLogoPath }}" alt="RSBSA Logo" style="width: 38px; height: 38px; vertical-align: middle; margin-left: 2px;">
            @endif
        </td>
        <td style="vertical-align: middle;">
            <div style="font-size: 8.2pt; font-weight: 600;">REGISTRY SYSTEM FOR BASIC SECTORS IN AGRICULTURE</div>
            <div style="font-size: 14.5pt; font-weight: 800; line-height: 1.05;">RSBSA Enrollment Form</div>
        </td>
    </tr>
</table>

<div class="outer-box">
    <div class="black-bar">PART 3: FARM PARCEL INFORMATION</div>

    <table class="parcel-tbl">
        <thead>
            <tr>
                <th style="width: 37%;">FARM PARCEL DESCRIPTION</th>
                <th style="width: 14%;">CROPPING SCHEDULE<br><span style="font-weight: 400; font-size: 5pt;">(Ex: Jan-Mar)</span></th>
                <th style="width: 15%;">COMMODITY</th>
                <th style="width: 8%;">SIZE (HA)</th>
                <th style="width: 8%;">NO. OF<br>HEADS<br>/TREES</th>
                <th style="width: 10%;">FARM TYPE<br><span style="font-weight: 400; font-size: 4.5pt;">(Refer to the list below; tingnan ang listahan sa ibaba)</span></th>
                <th style="width: 8%;">Organic<br>Agri?<br>(Y/N)</th>
            </tr>
        </thead>
        <tbody>
            @for ($pIdx = 0; $pIdx < 3; $pIdx++)
                @php
                    $p = $parcels[$pIdx] ?? [];
                    $ad = strtolower(trim((string) ($p['within_ancestral_domain'] ?? '')));
                    $arb = strtolower(trim((string) ($p['is_arb'] ?? '')));
                    $own = strtolower(trim((string) ($p['ownership_type'] ?? '')));
                    $oRsbsa = str_pad(substr(preg_replace('/[^A-Za-z0-9]/', '', strtoupper((string) ($p['owner_rsbsa_number'] ?? ''))), 0, 15), 15, ' ');
                    $tRsbsa = str_pad(substr(preg_replace('/[^A-Za-z0-9]/', '', strtoupper((string) ($p['rotational_tiller_rsbsa'] ?? ''))), 0, 15), 15, ' ');
                @endphp
                <tr>
                    <td rowspan="4" style="padding: 3px 4px;">
                        <table>
                            <tr>
                                <td style="width: 14px; border: none; padding: 0; font-size: 9pt; font-weight: 800; vertical-align: middle; text-align: center;">
                                    {{ $pIdx + 1 }}
                                </td>
                                <td style="border: none; padding: 0 0 0 3px; font-size: 5.2pt; line-height: 1.15;">
                                    <table>
                                        <tr>
                                            <td style="width: 34%; border: none; padding: 0; font-weight: 800;">FARM<br>LOCATION:</td>
                                            <td style="border: none; padding: 0;">
                                                <div class="uline" style="min-height: 10px; font-size: 6pt;">{{ $upper($p['barangay'] ?? '') }}</div>
                                                <div class="sub" style="font-size: 4.3pt;">BARANGAY</div>
                                            </td>
                                        </tr>
                                    </table>
                                    <div class="uline" style="min-height: 10px; font-size: 6pt;">{{ $upper($p['municipality_province'] ?? '') }}</div>
                                    <div class="sub" style="font-size: 4.3pt;">CITY/MUNICIPALITY, PROVINCE</div>

                                    <div style="margin-top: 2px;">
                                        <strong>TOTAL PARCEL AREA (Ha):</strong>
                                        <span style="display: inline-block; border-bottom: 0.7px solid #000; min-width: 44px; text-align: center; font-weight: 700;">{{ $p['total_area_ha'] ?? '' }}</span> ha
                                    </div>
                                    <div style="margin-top: 1.5px;">
                                        Within Ancestral Domain (AD) &nbsp;{!! $chkSm($ad === 'yes') !!} Yes &nbsp;{!! $chkSm($ad === 'no') !!} No
                                    </div>
                                    <div style="margin-top: 1.5px;">
                                        Agrarian Reform Beneficiary (ARB) &nbsp;{!! $chkSm($arb === 'yes') !!} Yes &nbsp;{!! $chkSm($arb === 'no') !!} No
                                    </div>
                                    <div style="margin-top: 2px;">
                                        <strong>Submitted Proof of Land Ownership<sup>1</sup>/ Farming Agreement<sup>2</sup></strong><br>
                                        <em style="font-size: 4.7pt;">(Refer to the list below; tingnan ang listahan sa ibaba):</em>
                                        <span style="display: inline-block; border-bottom: 0.7px solid #000; min-width: 34px; text-align: center; font-weight: 700;">{{ $upper($p['ownership_doc_code'] ?? '') }}</span>
                                    </div>
                                    <div style="margin-top: 2px;">
                                        <strong>Type of Ownership/Tenure:</strong><br>
                                        {!! $chkSm(str_contains($own, 'owner')) !!} Registered Owner &nbsp;&nbsp;
                                        {!! $chkSm(str_contains($own, 'lessee')) !!} Lessee<br>
                                        {!! $chkSm(str_contains($own, 'tenant')) !!} Tenant &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
                                        {!! $chkSm($own !== '' && !str_contains($own, 'owner') && !str_contains($own, 'lessee') && !str_contains($own, 'tenant')) !!} Others
                                    </div>
                                    <div style="margin-top: 2px;">
                                        <strong>Name of Land Owner:</strong>
                                        <span style="display: inline-block; border-bottom: 0.7px solid #000; min-width: 95px; font-weight: 700; padding: 0 2px;">{{ $upper($p['land_owner_name'] ?? '') }}</span>
                                        <div style="font-size: 4.2pt; text-align: right; padding-right: 6px;">FIRST NAME &nbsp;&nbsp;&nbsp;&nbsp; SURNAME &nbsp;&nbsp;&nbsp;&nbsp; EXT NAME</div>
                                    </div>
                                    <div style="margin-top: 1.5px;">
                                        <span style="font-size: 4.6pt;"><strong>RSBSA Number</strong> (system-generated):</span>
                                        <div style="margin-top: 1px;">
                                            <span class="dbox-xs">{{ $oRsbsa[0] === ' ' ? "\u{00A0}" : $oRsbsa[0] }}</span><span class="dbox-xs">{{ $oRsbsa[1] === ' ' ? "\u{00A0}" : $oRsbsa[1] }}</span>-<span class="dbox-xs">{{ $oRsbsa[2] === ' ' ? "\u{00A0}" : $oRsbsa[2] }}</span><span class="dbox-xs">{{ $oRsbsa[3] === ' ' ? "\u{00A0}" : $oRsbsa[3] }}</span>-<span class="dbox-xs">{{ $oRsbsa[4] === ' ' ? "\u{00A0}" : $oRsbsa[4] }}</span><span class="dbox-xs">{{ $oRsbsa[5] === ' ' ? "\u{00A0}" : $oRsbsa[5] }}</span>-<span class="dbox-xs">{{ $oRsbsa[6] === ' ' ? "\u{00A0}" : $oRsbsa[6] }}</span><span class="dbox-xs">{{ $oRsbsa[7] === ' ' ? "\u{00A0}" : $oRsbsa[7] }}</span><span class="dbox-xs">{{ $oRsbsa[8] === ' ' ? "\u{00A0}" : $oRsbsa[8] }}</span>-<span class="dbox-xs">{{ $oRsbsa[9] === ' ' ? "\u{00A0}" : $oRsbsa[9] }}</span><span class="dbox-xs">{{ $oRsbsa[10] === ' ' ? "\u{00A0}" : $oRsbsa[10] }}</span><span class="dbox-xs">{{ $oRsbsa[11] === ' ' ? "\u{00A0}" : $oRsbsa[11] }}</span><span class="dbox-xs">{{ $oRsbsa[12] === ' ' ? "\u{00A0}" : $oRsbsa[12] }}</span><span class="dbox-xs">{{ $oRsbsa[13] === ' ' ? "\u{00A0}" : $oRsbsa[13] }}</span><span class="dbox-xs">{{ $oRsbsa[14] === ' ' ? "\u{00A0}" : $oRsbsa[14] }}</span>
                                        </div>
                                    </div>
                                </td>
                            </tr>
                        </table>
                    </td>
                    {{-- Row 1: Primary Commodity --}}
                    <td style="height: 24px; text-align: center; vertical-align: middle; font-weight: 700;">{{ $upper($p['cropping_schedule'] ?? '') }}</td>
                    <td style="text-align: center; vertical-align: middle; font-weight: 700;">{{ $upper($p['commodity'] ?? '') }}</td>
                    <td style="text-align: center; vertical-align: middle; font-weight: 700;">{{ $p['size_ha'] ?? '' }}</td>
                    <td style="text-align: center; vertical-align: middle; font-weight: 700;">{{ $p['no_of_heads_trees'] ?? '' }}</td>
                    <td style="text-align: center; vertical-align: middle; font-weight: 700;">{{ $mapFarmType($p['farm_type'] ?? '') }}</td>
                    <td style="text-align: center; vertical-align: middle; font-weight: 700;">{{ $upper($p['organic_agri'] ?? '') }}</td>
                </tr>
                <tr>
                    {{-- Row 2: Additional Commodity --}}
                    <td style="height: 19px;">&nbsp;</td>
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                </tr>
                <tr>
                    <td colspan="6" class="intercrop-row">For intercropping, use the row below</td>
                </tr>
                <tr>
                    {{-- Row 4: Intercropping --}}
                    <td style="height: 19px;">&nbsp;</td>
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                </tr>
                {{-- Rotational Tiller & Remarks strip --}}
                <tr>
                    <td colspan="7" style="padding: 0;">
                        <table>
                            <tr>
                                <td style="width: 17%; background: #d9d9d9; border: none; border-right: 0.8px solid #000; padding: 3px 5px; font-weight: 800; font-size: 5.8pt; vertical-align: middle;">
                                    ROTATIONAL TILLER:
                                </td>
                                <td style="width: 47%; border: none; border-right: 0.8px solid #000; padding: 2px 5px; font-size: 5.3pt;">
                                    <div><strong>FULL NAME:</strong> <span style="font-weight: 700;">{{ $upper($p['rotational_tiller_name'] ?? '') }}</span></div>
                                    <div style="margin-top: 1.5px;">
                                        <strong>RSBSA Number (system-generated):</strong>
                                        <span class="dbox-xs">{{ $tRsbsa[0] === ' ' ? "\u{00A0}" : $tRsbsa[0] }}</span><span class="dbox-xs">{{ $tRsbsa[1] === ' ' ? "\u{00A0}" : $tRsbsa[1] }}</span>-<span class="dbox-xs">{{ $tRsbsa[2] === ' ' ? "\u{00A0}" : $tRsbsa[2] }}</span><span class="dbox-xs">{{ $tRsbsa[3] === ' ' ? "\u{00A0}" : $tRsbsa[3] }}</span>-<span class="dbox-xs">{{ $tRsbsa[4] === ' ' ? "\u{00A0}" : $tRsbsa[4] }}</span><span class="dbox-xs">{{ $tRsbsa[5] === ' ' ? "\u{00A0}" : $tRsbsa[5] }}</span>-<span class="dbox-xs">{{ $tRsbsa[6] === ' ' ? "\u{00A0}" : $tRsbsa[6] }}</span><span class="dbox-xs">{{ $tRsbsa[7] === ' ' ? "\u{00A0}" : $tRsbsa[7] }}</span><span class="dbox-xs">{{ $tRsbsa[8] === ' ' ? "\u{00A0}" : $tRsbsa[8] }}</span>-<span class="dbox-xs">{{ $tRsbsa[9] === ' ' ? "\u{00A0}" : $tRsbsa[9] }}</span><span class="dbox-xs">{{ $tRsbsa[10] === ' ' ? "\u{00A0}" : $tRsbsa[10] }}</span><span class="dbox-xs">{{ $tRsbsa[11] === ' ' ? "\u{00A0}" : $tRsbsa[11] }}</span><span class="dbox-xs">{{ $tRsbsa[12] === ' ' ? "\u{00A0}" : $tRsbsa[12] }}</span><span class="dbox-xs">{{ $tRsbsa[13] === ' ' ? "\u{00A0}" : $tRsbsa[13] }}</span><span class="dbox-xs">{{ $tRsbsa[14] === ' ' ? "\u{00A0}" : $tRsbsa[14] }}</span>
                                    </div>
                                </td>
                                <td style="width: 12%; background: #d9d9d9; border: none; border-right: 0.8px solid #000; padding: 3px 5px; font-weight: 800; font-size: 5.8pt; vertical-align: middle;">
                                    REMARKS:
                                </td>
                                <td style="width: 24%; border: none; padding: 2.5px 5px; font-size: 5.6pt; font-weight: 700;">
                                    {{ $upper($p['remarks'] ?? '') }}
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            @endfor
        </tbody>
    </table>

    {{-- ACCEPTED PROOF OF IDENTITY / LAND OWNERSHIP / FARM TYPE LEGEND --}}
    <table class="legend-box">
        <tr>
            <td style="width: 34%;">
                <div style="font-weight: 800; margin-bottom: 2px;">ACCEPTED PROOF OF IDENTITY (ID/DOCUMENT)</div>
                <table>
                    <tr>
                        <td style="width: 50%; border: none; padding: 0;">
                            &bull; Birth Certificate<br>
                            &bull; PhilID/National ID/E-PhilID<br>
                            &bull; Passport<br>
                            &bull; Driver's License<br>
                            &bull; e-Card / UMID<br>
                            &bull; SSS ID<br>
                            &bull; PRC ID<br>
                            &bull; IBP ID<br>
                            &bull; NBI Clearance<br>
                            &bull; Voter's ID
                        </td>
                        <td style="width: 50%; border: none; padding: 0;">
                            &bull; TIN ID<br>
                            &bull; Pag-IBIG ID<br>
                            &bull; Senior Citizen ID<br>
                            &bull; PWD ID<br>
                            &bull; Solo Parent ID<br>
                            &bull; 4Ps ID<br>
                            &bull; Postal ID<br>
                            &bull; PhilHealth ID<br>
                            &bull; City/Municipal/Barangay ID<br>
                            &bull; Employee/School ID
                        </td>
                    </tr>
                </table>
            </td>
            <td style="width: 48%;">
                <div style="font-weight: 800; margin-bottom: 2px;">ACCEPTED PROOF OF LAND OWNERSHIP<sup>1</sup> / FARMING AGREEMENT<sup>2</sup> (DOCUMENT)</div>
                <table>
                    <tr>
                        <td style="width: 50%; border: none; padding: 0;">
                            (a) Certificate of Land Transfer<br>
                            (b) Emancipation Patent<br>
                            (c) Individual Certificate of Land Ownership Award (CLOA)<br>
                            (d) Collective CLOA<br>
                            (e) Co-ownership CLOA<br>
                            (f) Agricultural sales patent<br>
                            (g) Homestead patent
                        </td>
                        <td style="width: 50%; border: none; padding: 0;">
                            (h) Free Patent<br>
                            (i) Certificate of Title or Regular Title<br>
                            (j) Certificate of Ancestral Domain Title<br>
                            (k) Certificate of Ancestral Land Title<br>
                            (l) Tax Declaration<br>
                            (m) Others (e.g. Barangay Certification, Lease or Tenancy Agreement)<br>
                            <div style="margin-top: 2px; font-size: 4.8pt;">
                                <sup>1</sup> - for Registered Owners<br>
                                <sup>2</sup> - for Tenants, Lessees, Others
                            </div>
                        </td>
                    </tr>
                </table>
            </td>
            <td style="width: 18%;">
                <div style="font-weight: 800; text-align: center; margin-bottom: 2px;">FARM TYPE</div>
                1 &nbsp;&nbsp;- &nbsp;Irrigated<br>
                2 &nbsp;&nbsp;- &nbsp;Rainfed Upland<br>
                3 &nbsp;&nbsp;- &nbsp;Rainfed Lowland<br>
                4 &nbsp;&nbsp;- &nbsp;Urban/Peri-Urban<br>
                5 &nbsp;&nbsp;- &nbsp;Nursery<br>
                N/A - Not Applicable<br>
                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;(for fisheries)
            </td>
        </tr>
    </table>

    {{-- PART 4: CONSENT FORM AND DATA PRIVACY NOTICE --}}
    <div class="black-bar">PART 4: CONSENT FORM AND DATA PRIVACY NOTICE</div>

    <div style="background: #d9d9d9; padding: 4px 8px; text-align: center; font-size: 5.8pt; line-height: 1.28; border-bottom: 0.8px solid #000;">
        I hereby declare that all information indicated in this form are true, correct and complete, and that they may be used by the Department of Agriculture for the purposes of registration to the RSBSA and other legitimate interests of the Department pursuant to its mandates. I am fully aware that I can be held liable for any misdeclaration or intentional omission made herein pursuant to applicable laws and regulations.<br>
        Furthermore, I hereby give consent to the Department of Agriculture to conduct validation activities on my declared farm parcels through the RSBSA Georeferencing Activity.
    </div>

    {{-- DATE / PRINTED NAME / SIGNATURE --}}
    <table>
        <tr>
            <td style="width: 16%; height: 26px; border-right: 0.8px solid #000; border-bottom: 0.8px solid #000; text-align: center; vertical-align: bottom; padding-bottom: 3px; font-weight: 700; font-size: 7pt;">
                {{ $dateSignedFormatted }}
            </td>
            <td style="width: 44%; border-right: 0.8px solid #000; border-bottom: 0.8px solid #000; text-align: center; vertical-align: bottom; padding-bottom: 3px; font-weight: 700; font-size: 7.2pt;">
                {{ $fullNameUpper }}
            </td>
            <td style="width: 40%; border-bottom: 0.8px solid #000;">&nbsp;</td>
        </tr>
        <tr style="background: #d9d9d9; font-weight: 800; font-size: 6pt; text-align: center;">
            <td style="border-right: 0.8px solid #000; border-bottom: 0.8px solid #000; padding: 2px;">DATE</td>
            <td style="border-right: 0.8px solid #000; border-bottom: 0.8px solid #000; padding: 2px;">PRINTED NAME OF REGISTRANT</td>
            <td style="border-bottom: 0.8px solid #000; padding: 2px;">SIGNATURE / THUMBMARK</td>
        </tr>
    </table>

    {{-- VERIFIED TRUE AND CORRECT BY --}}
    <div style="padding: 3px 6px 4px 6px;">
        <div style="font-size: 6pt; font-weight: 800; margin-bottom: 2px;">VERIFIED TRUE AND CORRECT BY:</div>
        <table>
            <tr>
                <td class="sig-cell" style="width: 30%;">
                    <div class="sig-line">{{ $upper($form['signatory_brgy'] ?? '') }}</div>
                    <div style="font-size: 4.5pt; margin-top: 1px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                    <div style="font-size: 4.8pt; font-weight: 700; line-height: 1.15;">
                        Barangay Chairperson / IA President / ICC/IPS Leader/Elder (IPs)/ C/Mun Veterinarian (Livestock)/ Mill District Officer (Sugarcane)/ C/MARO (ARBs)
                    </div>
                </td>
                <td class="sig-cell" style="width: 24%;">
                    <div class="sig-line">{{ $upper($form['signatory_mafc'] ?? '') }}</div>
                    <div style="font-size: 4.5pt; margin-top: 1px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                    <div style="font-size: 5pt; font-weight: 700; line-height: 1.15;">
                        City/Municipal Agri-Fishery Council (C/MAFC)<br>Chairperson
                    </div>
                </td>
                <td class="sig-cell" style="width: 24%;">
                    <div class="sig-line">{{ $upper($form['signatory_agriculturist'] ?? '') }}</div>
                    <div style="font-size: 4.5pt; margin-top: 1px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                    <div style="font-size: 5pt; font-weight: 700; line-height: 1.15;">
                        City/Municipal Agriculturist (C/MA)<br><em style="font-weight: 400;">required</em>
                    </div>
                </td>
                <td class="sig-cell" style="width: 22%;">
                    <div class="sig-line">{{ $upper($form['signatory_enumerator'] ?? '') }}</div>
                    <div style="font-size: 4.5pt; margin-top: 1px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                    <div style="font-size: 5pt; font-weight: 700; line-height: 1.15;">
                        Enumerator (if administered)<br><em style="font-weight: 400;">required</em>
                    </div>
                </td>
            </tr>
        </table>
    </div>

    {{-- DATA PRIVACY NOTICE --}}
    <div class="shaded-bar" style="text-align: center;">DATA PRIVACY NOTICE</div>
    <div style="padding: 4px 8px; text-align: center; font-size: 5pt; line-height: 1.25; border-bottom: 0.8px solid #000;">
        The Department of Agriculture (DA) commits to uphold your rights to privacy as a data subject under the Data Privacy Act of 2012 (DPA). In this regard, the DA shall strictly implement controls and measures compliant to the DPA, its IRR, and the Circulars issued by the National Privacy Commission. All personal information collected through this Form shall be used for purposes of documentation, planning, and policy-making, reporting and other connected processes in availing of agri-fishery related interventions. Your information is retained for the duration necessary for the aforesaid purposes, complying with applicable laws and regulations. Personal data processed is not shared with any other party, unless such disclosure is allowed under the DPA. As a data subject, you have the right to reasonable access to personal data, correction of inaccuracies, deletion of information, objection to processing, data portability, claim for compensation for harm caused by misuse, and the option to file a complaint with the NPC for violation of privacy rights.<br>
        For any data privacy-related concerns, you may contact the Data Privacy Officer at <strong>dpo@da.gov.ph</strong>.
    </div>

    {{-- BOTTOM SIGNATORIES --}}
    <div style="padding: 2px 6px 4px 6px;">
        <table>
            <tr>
                <td class="sig-cell" style="width: 30%;">
                    <div class="sig-line" style="height: 14px; padding-top: 3px;"></div>
                    <div style="font-size: 4.8pt; font-weight: 700; line-height: 1.15; margin-top: 1px;">
                        Barangay Chairperson / IA President / ICC/IPS Leader/Elder (IPs)/ C/Mun Veterinarian (Livestock)/ Mill District Officer (Sugarcane)/ C/MARO (ARBs)
                    </div>
                </td>
                <td class="sig-cell" style="width: 24%;">
                    <div class="sig-line" style="height: 14px; padding-top: 3px;"></div>
                    <div style="font-size: 5pt; font-weight: 700; line-height: 1.15; margin-top: 1px;">
                        City/Municipal Agri-Fishery Council (C/MAFC)<br>Chairperson
                    </div>
                </td>
                <td class="sig-cell" style="width: 24%;">
                    <div class="sig-line" style="height: 14px; padding-top: 3px;"></div>
                    <div style="font-size: 5pt; font-weight: 700; line-height: 1.15; margin-top: 1px;">
                        City/Municipal Agriculturist (C/MA)<br><em style="font-weight: 400;">required</em>
                    </div>
                </td>
                <td class="sig-cell" style="width: 22%;">
                    <div class="sig-line" style="height: 14px; padding-top: 3px;"></div>
                    <div style="font-size: 5pt; font-weight: 700; line-height: 1.15; margin-top: 1px;">
                        Enumerator (if administered)<br><em style="font-weight: 400;">required</em>
                    </div>
                </td>
            </tr>
        </table>
    </div>
</div>
<div class="not-for-sale">THIS OFFICIAL RSBSA ENROLLMENT FORM IS NOT FOR SALE</div>

</body>
</html>
