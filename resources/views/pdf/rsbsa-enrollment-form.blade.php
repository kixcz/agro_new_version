@php
    $upper = static fn ($v) => strtoupper(trim((string) ($v ?? '')));
    $chk = static fn (bool $cond) => $cond
        ? '<span class="cb">X</span>'
        : '<span class="cb">&nbsp;</span>';

    $sex = strtolower(trim((string) ($form['sex'] ?? '')));
    $civil = strtolower(trim((string) ($form['civil_status'] ?? '')));
    $edu = strtolower(trim((string) ($form['highest_formal_education'] ?? '')));
    $rel = strtolower(trim((string) ($form['religion'] ?? '')));
    $liv = strtolower(trim((string) ($form['main_livelihood'] ?? 'farmer')));

    $dobRaw = trim((string) ($form['date_of_birth'] ?? ''));
    $dobMon = $dobRaw ? strtoupper(date('M', strtotime($dobRaw))) : '   ';
    $dobDay = $dobRaw ? date('d', strtotime($dobRaw)) : '  ';
    $dobYr  = $dobRaw ? date('Y', strtotime($dobRaw)) : '    ';

    $mobileDigits = preg_replace('/\D+/', '', (string) ($form['mobile_number'] ?? ''));
    if (strlen($mobileDigits) === 10 && str_starts_with($mobileDigits, '9')) {
        $mobileDigits = '0' . $mobileDigits;
    }
    $mobileDigits = str_pad(substr($mobileDigits ?: '09', 0, 11), 11, ' ');

    $txType = strtolower(trim((string) ($form['transaction_code_type'] ?? '')));
    $txCode = preg_replace('/[^A-Za-z0-9]/', '', strtoupper((string) ($form['transaction_code'] ?? '')));
    $pcnStr = $txType === 'pcn' ? str_pad(substr($txCode, 0, 16), 16, ' ') : str_repeat(' ', 16);
    $trnStr = $txType === 'trn' ? str_pad(substr($txCode, 0, 29), 29, ' ') : str_repeat(' ', 29);

    $rsbsaClean = preg_replace('/[^A-Za-z0-9]/', '', strtoupper((string) ($form['rsbsa_number'] ?? '')));
    $rsbsaSegs = [
        substr($rsbsaClean, 0, 2),
        substr($rsbsaClean, 2, 2),
        substr($rsbsaClean, 4, 2),
        substr($rsbsaClean, 6, 3),
        substr($rsbsaClean, 9, 6),
    ];

    $photoPath = null;
    if (!empty($farmer->picture_id)) {
        $candidate = public_path(ltrim((string) $farmer->picture_id, '/'));
        if (file_exists($candidate)) {
            $photoPath = $candidate;
        }
    }

    $qrPath = null;
    if (!empty($farmer->qr_code)) {
        $candQr = storage_path('app/public/' . ltrim((string) $farmer->qr_code, '/'));
        if (file_exists($candQr)) {
            $qrPath = $candQr;
        }
    }

    $logoPath = file_exists(public_path('da logo.jpg'))
        ? public_path('da logo.jpg')
        : (file_exists(public_path('da logo.png'))
            ? public_path('da logo.png')
            : public_path('agroprofiler_logo.png'));

    $parcels = $form['parcels'] ?? [];
    while (count($parcels) < 3) {
        $parcels[] = [];
    }

    $mapFarmType = static function ($raw): string {
        $v = strtolower(trim((string) $raw));
        if ($v === '' || $v === '1' || str_contains($v, 'irrigat')) return '1';
        if ($v === '2' || str_contains($v, 'upland')) return '2';
        if ($v === '3' || str_contains($v, 'lowland')) return '3';
        if ($v === '4' || str_contains($v, 'urban')) return '4';
        if ($v === '5' || str_contains($v, 'nursery')) return '5';
        if (str_contains($v, 'n/a') || str_contains($v, 'fish')) return 'N/A';
        return strtoupper((string) $raw);
    };

    $fullNameUpper = $upper(trim(($form['first_name'] ?? '') . ' ' . ($form['middle_name'] ?? '') . ' ' . ($form['surname'] ?? '') . ' ' . ($form['extension_name'] ?? '')));
@endphp
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>RSBSA Enrollment Form (01-2024) - {{ $fullNameUpper }}</title>
    <style>
        @page {
            size: 8.5in 13in;
            margin: 0.2in 0.24in 0.18in 0.24in;
        }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            padding: 0;
            font-family: Arial, Helvetica, sans-serif;
            font-size: 7pt;
            color: #000000;
            background: #ffffff;
            line-height: 1.22;
        }
        table { border-collapse: collapse; width: 100%; }
        .page-break { page-break-before: always; }

        .rev-tag {
            text-align: right;
            font-size: 5.8pt;
            font-weight: 700;
            color: #222;
            margin-bottom: 2px;
        }
        .form-border {
            border: 1.4px solid #000000;
        }
        .section-bar {
            background: #000000;
            color: #ffffff;
            font-weight: 800;
            font-size: 8.2pt;
            letter-spacing: 0.3px;
            padding: 3.5px 7px;
            text-transform: uppercase;
        }
        .instr-bar {
            background: #ffffff;
            border-top: 1px solid #000;
            border-bottom: 1px solid #000;
            padding: 2.5px 6px;
            font-size: 6.4pt;
        }
        .cell {
            border: 0.8px solid #000;
            padding: 4px 5px;
            vertical-align: top;
        }
        .lbl {
            font-size: 6.3pt;
            font-weight: 700;
            text-transform: uppercase;
            color: #000;
        }
        .sublbl {
            font-size: 5.8pt;
            color: #222;
            font-weight: 400;
        }
        .val-line {
            border-bottom: 0.8px solid #000;
            min-height: 15px;
            font-size: 8pt;
            font-weight: 700;
            padding: 2px 3px 1px 3px;
            text-transform: uppercase;
        }
        .addr-box {
            border: 0.8px solid #333;
            border-radius: 4px;
            min-height: 19px;
            font-size: 7.5pt;
            font-weight: 700;
            padding: 3px 5px;
            text-transform: uppercase;
        }
        .addr-gray { background: #eceef1; }
        .addr-white { background: #ffffff; }
        .cb {
            display: inline-block;
            width: 11px;
            height: 11px;
            border: 0.9px solid #000;
            text-align: center;
            line-height: 10.5px;
            font-size: 8pt;
            font-weight: 800;
            vertical-align: middle;
            margin-right: 3px;
            background: #ffffff;
            color: #000000;
        }
        .char-box {
            display: inline-block;
            width: 13px;
            height: 14px;
            border: 0.7px solid #666;
            text-align: center;
            line-height: 13.5px;
            font-size: 7.2pt;
            font-weight: 700;
            vertical-align: middle;
            margin-right: -0.7px;
            background: #fff;
        }
        .char-box-sm {
            display: inline-block;
            width: 10px;
            height: 13px;
            border: 0.7px solid #666;
            text-align: center;
            line-height: 12.5px;
            font-size: 6.5pt;
            font-weight: 700;
            vertical-align: middle;
            margin-right: -0.7px;
            background: #fff;
        }
        .seg-box {
            display: inline-block;
            border: 0.7px solid #666;
            height: 14px;
            line-height: 13.5px;
            padding: 0 4px;
            font-size: 7pt;
            font-weight: 700;
            text-align: center;
            vertical-align: middle;
            background: #fff;
        }
        .pic-box {
            border: 1px solid #000;
            width: 126px;
            height: 126px;
            text-align: center;
            vertical-align: middle;
            padding: 3px;
        }
        .stub-wrap {
            border-top: 1.2px dashed #444;
            padding: 6px 6px 5px 6px;
        }
        .finder-box {
            border: 0.9px solid #000;
            border-radius: 5px;
            background: #f3f4f6;
            padding: 5px 7px;
            font-size: 6.2pt;
            line-height: 1.25;
        }
        .not-for-sale {
            text-align: center;
            font-size: 6.5pt;
            font-weight: 800;
            letter-spacing: 0.4px;
            margin-top: 3px;
        }
        .parcel-hdr th {
            background: #d9dcdf;
            color: #000;
            border: 0.8px solid #000;
            font-size: 6.2pt;
            font-weight: 800;
            text-align: center;
            padding: 4px 2px;
            text-transform: uppercase;
        }
        .intercrop-bar {
            background: #e5e7eb;
            border: 0.8px solid #000;
            font-size: 6pt;
            font-weight: 700;
            font-style: italic;
            padding: 2px 5px;
        }
        .tiller-bar {
            background: #e5e7eb;
            border: 0.8px solid #000;
            font-size: 6.4pt;
            font-weight: 800;
            padding: 3px 5px;
        }
        .ref-box {
            background: #eceef1;
            border: 0.8px solid #000;
            font-size: 5.8pt;
            line-height: 1.22;
            padding: 4px 5px;
            vertical-align: top;
        }
        .sig-line {
            border-bottom: 0.8px solid #000;
            height: 22px;
            text-align: center;
            font-size: 7pt;
            font-weight: 700;
            vertical-align: bottom;
            padding-bottom: 1px;
        }
        .privacy-hdr {
            background: #d9dcdf;
            border-top: 0.8px solid #000;
            border-bottom: 0.8px solid #000;
            text-align: center;
            font-size: 7pt;
            font-weight: 800;
            padding: 2px 4px;
            text-transform: uppercase;
        }
    </style>
</head>
<body>

{{-- ════════════════════════════════════════════════════════════════════════
     PAGE 1
════════════════════════════════════════════════════════════════════════ --}}
<div class="rev-tag">REVISED VERSION: 01-2024</div>

<div class="form-border">
    {{-- Top Header + 2x2 Picture --}}
    <table>
        <tr>
            <td style="width: 76%; padding: 5px 7px; vertical-align: top;">
                <table>
                    <tr>
                        <td style="width: 60px; vertical-align: middle;">
                            @if (file_exists($logoPath))
                                <img src="{{ $logoPath }}" alt="DA Logo" style="width: 54px; height: 54px;">
                            @endif
                        </td>
                        <td style="vertical-align: middle; padding-left: 4px;">
                            <div style="font-size: 8.5pt; font-weight: 700; letter-spacing: 0.3px;">REGISTRY SYSTEM FOR BASIC SECTORS IN AGRICULTURE</div>
                            <div style="font-size: 17pt; font-weight: 900; letter-spacing: 0.1px; margin-top: 1px;">RSBSA Enrollment Form</div>
                        </td>
                    </tr>
                </table>

                <table style="margin-top: 6px;">
                    <tr>
                        <td colspan="2" class="lbl" style="padding-bottom: 3px; font-size: 6.8pt;">TRANSACTION CODE:</td>
                    </tr>
                    <tr>
                        <td style="width: 24%; font-size: 6.4pt; font-weight: 700; padding: 2px 0; line-height: 1.1;">With PhilID/<br>ePhilID? PCN:</td>
                        <td style="padding: 2px 0;">
                            @for ($g = 0; $g < 4; $g++)
                                <span class="seg-box" style="width: 56px;">{!! e(trim(substr($pcnStr, $g * 4, 4))) ?: '&nbsp;' !!}</span>
                                @if ($g < 3)<span style="padding: 0 3px; font-weight: 700;">–</span>@endif
                            @endfor
                        </td>
                    </tr>
                    <tr>
                        <td style="font-size: 6.4pt; font-weight: 700; padding: 3px 0; line-height: 1.1;">No PhilID/<br>ePhilID? TRN:</td>
                        <td style="padding: 3px 0;">
                            @for ($c = 0; $c < 29; $c++)
                                <span class="char-box-sm">{!! $trnStr[$c] === ' ' ? '&nbsp;' : e($trnStr[$c]) !!}</span>
                            @endfor
                        </td>
                    </tr>
                </table>
            </td>
            <td style="width: 24%; padding: 6px 8px; text-align: center; vertical-align: middle;">
                <table style="width: 124px; margin: 0 auto;">
                    <tr>
                        <td class="pic-box">
                            @if ($photoPath)
                                <img src="{{ $photoPath }}" alt="2x2 Photo" style="width: 116px; height: 116px; object-fit: cover;">
                            @else
                                <div style="font-size: 9.5pt; font-weight: 800; margin-bottom: 18px;">2x2<br>PICTURE</div>
                                <div style="font-size: 7.5pt; font-weight: 600;">PHOTO TAKEN<br>WITHIN 6 MONTHS</div>
                            @endif
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    <div class="instr-bar">
        <strong>INSTRUCTIONS (PANUTO): Write in CAPITAL LETTERS. Put X on the box of your answer.</strong> <em>(Magsulat gamit ang MALALAKING LETRA. Lagyan ng X ang kahon ng iyong sagot.)</em>
    </div>

    {{-- PART 1: PERSONAL INFORMATION --}}
    <div class="section-bar">PART 1: PERSONAL INFORMATION</div>

    {{-- Row 1: Surname & First Name --}}
    <table>
        <tr>
            <td style="width: 50%; padding: 5px 8px 3px 8px; border-right: 0.8px solid #fff;">
                <div class="val-line">{{ $upper($form['surname'] ?? '') }}</div>
                <div style="text-align: center; font-size: 6.2pt; margin-top: 2px;"><strong>SURNAME</strong> (APELYIDO)</div>
            </td>
            <td style="width: 50%; padding: 5px 8px 3px 8px;">
                <div class="val-line">{{ $upper($form['first_name'] ?? '') }}</div>
                <div style="text-align: center; font-size: 6.2pt; margin-top: 2px;"><strong>FIRST NAME</strong> (PANGALAN)</div>
            </td>
        </tr>
    </table>

    {{-- Row 2: Middle Name, Extension Name, Sex --}}
    <table style="border-bottom: 0.8px solid #000;">
        <tr>
            <td style="width: 48%; padding: 3px 8px 5px 8px; vertical-align: top;">
                <div class="val-line">{{ !empty($form['no_middle_name']) ? '' : $upper($form['middle_name'] ?? '') }}</div>
                <div style="text-align: center; font-size: 6.2pt; margin-top: 2px;"><strong>MIDDLE NAME</strong> (GITNANG PANGALAN)</div>
                <div style="text-align: center; font-size: 6pt; margin-top: 2px;">
                    {!! $chk(!empty($form['no_middle_name'])) !!} <em>No Middle Name (Legal na walang gitnang pangalan)</em>
                </div>
            </td>
            <td style="width: 19%; padding: 3px 6px 5px 6px; vertical-align: top;">
                <div class="val-line">{{ !empty($form['no_extension_name']) ? '' : $upper($form['extension_name'] ?? '') }}</div>
                <div style="text-align: center; font-size: 6.2pt; margin-top: 2px;"><strong>EXTENSION NAME</strong></div>
                <div style="text-align: center; font-size: 6pt; margin-top: 2px;">
                    {!! $chk(!empty($form['no_extension_name'])) !!} <em>No Extension Name</em>
                </div>
            </td>
            <td style="width: 33%; padding: 5px 6px; border-left: 0.8px solid #000; border-top: 0.8px solid #000; vertical-align: middle;">
                <table style="width: 100%;">
                    <tr>
                        <td style="width: 38%; font-size: 6.2pt;"><strong>SEX</strong> (KASARIAN):</td>
                        <td style="width: 31%; font-size: 6.2pt;">{!! $chk($sex === 'male' || $sex === 'm') !!} <strong>Male</strong><br><span style="padding-left: 14px;">(Lalaki)</span></td>
                        <td style="width: 31%; font-size: 6.2pt;">{!! $chk($sex === 'female' || $sex === 'f') !!} <strong>Female</strong><br><span style="padding-left: 14px;">(Babae)</span></td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    {{-- Permanent Address --}}
    <table style="border-bottom: 0.8px solid #000;">
        <tr>
            <td style="padding: 5px 7px;">
                <table>
                    <tr>
                        <td style="width: 21%; vertical-align: middle; font-size: 6.4pt;">
                            <strong>PERMANENT ADDRESS</strong><br>(PERMANENTENG TIRAHAN)
                        </td>
                        <td style="width: 21%; padding-right: 4px;">
                            <div class="addr-box addr-gray">{{ $upper($form['house_lot_purok'] ?? '') }}</div>
                            <div style="text-align: center; font-size: 5.4pt; margin-top: 1px;">HOUSE/LOT/BLDG NO./PUROK</div>
                        </td>
                        <td style="width: 29%; padding-right: 4px;">
                            <div class="addr-box addr-gray">{{ $upper($form['street_sitio_subdivision'] ?? '') }}</div>
                            <div style="text-align: center; font-size: 5.4pt; margin-top: 1px;">STREET/SITIO/SUBDIVISION</div>
                        </td>
                        <td style="width: 29%;">
                            <div class="addr-box addr-gray">{{ $upper($form['barangay'] ?? '') }}</div>
                            <div style="text-align: center; font-size: 5.4pt; margin-top: 1px;">BARANGAY</div>
                        </td>
                    </tr>
                </table>
                <table style="margin-top: 5px;">
                    <tr>
                        <td style="width: 33.3%; padding-right: 5px;">
                            <div class="addr-box addr-white">{{ $upper($form['municipality_city'] ?? '') }}</div>
                            <div style="text-align: center; font-size: 5.4pt; margin-top: 1px;">CITY/MUNICIPALITY</div>
                        </td>
                        <td style="width: 33.3%; padding-right: 5px;">
                            <div class="addr-box addr-white">{{ $upper($form['province'] ?? '') }}</div>
                            <div style="text-align: center; font-size: 5.4pt; margin-top: 1px;">PROVINCE</div>
                        </td>
                        <td style="width: 33.3%;">
                            <div class="addr-box addr-white">{{ $upper($form['region'] ?? '') }}</div>
                            <div style="text-align: center; font-size: 5.4pt; margin-top: 1px;">REGION</div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    {{-- Provincial Address (NCR Only) --}}
    <table style="border-bottom: 0.8px solid #000;">
        <tr>
            <td style="padding: 4px 7px 5px 7px;">
                <div style="font-size: 7pt; font-weight: 700; margin-bottom: 3px;">
                    Answer only if declared permanent address is in NCR (Sagutan lamang kung ang permanenteng tirahan ay sa NCR).
                </div>
                <table>
                    <tr>
                        <td style="width: 21%; vertical-align: middle; font-size: 6.2pt;">
                            <strong>PROVINCIAL ADDRESS</strong><br>(TIRAHAN SA LABAS NG NCR)
                        </td>
                        <td style="width: 21%; padding-right: 4px;">
                            <div class="addr-box addr-gray">{{ $upper($form['prov_house_lot_purok'] ?? '') }}</div>
                            <div style="text-align: center; font-size: 5.2pt; margin-top: 1px;">HOUSE/LOT/BLDG NO./PUROK</div>
                        </td>
                        <td style="width: 29%; padding-right: 4px;">
                            <div class="addr-box addr-gray">{{ $upper($form['prov_street_sitio_subdivision'] ?? '') }}</div>
                            <div style="text-align: center; font-size: 5.2pt; margin-top: 1px;">STREET/SITIO/SUBDIVISION</div>
                        </td>
                        <td style="width: 29%;">
                            <div class="addr-box addr-gray">{{ $upper($form['prov_barangay'] ?? '') }}</div>
                            <div style="text-align: center; font-size: 5.2pt; margin-top: 1px;">BARANGAY</div>
                        </td>
                    </tr>
                </table>
                <table style="margin-top: 4px;">
                    <tr>
                        <td style="width: 33.3%; padding-right: 5px;">
                            <div class="addr-box addr-white">{{ $upper($form['prov_municipality_city'] ?? '') }}</div>
                            <div style="text-align: center; font-size: 5.2pt; margin-top: 1px;">CITY/MUNICIPALITY</div>
                        </td>
                        <td style="width: 33.3%; padding-right: 5px;">
                            <div class="addr-box addr-white">{{ $upper($form['prov_province'] ?? '') }}</div>
                            <div style="text-align: center; font-size: 5.2pt; margin-top: 1px;">PROVINCE</div>
                        </td>
                        <td style="width: 33.3%;">
                            <div class="addr-box addr-white">{{ $upper($form['prov_region'] ?? '') }}</div>
                            <div style="text-align: center; font-size: 5.2pt; margin-top: 1px;">REGION</div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    {{-- Middle Two-Column Block --}}
    <table>
        <tr>
            {{-- LEFT 55% --}}
            <td style="width: 55%; border-right: 0.8px solid #000; padding: 0; vertical-align: top;">
                {{-- DOB + Place of Birth + Mother's Maiden Name --}}
                <div style="padding: 4px 6px; border-bottom: 0.8px solid #000;">
                    <table>
                        <tr>
                            <td style="width: 49%; vertical-align: top; padding-right: 4px;">
                                <div class="lbl">DATE OF BIRTH</div>
                                <div class="sublbl" style="margin-bottom: 4px;">(PETSA NG KAPANGANAKAN)</div>
                                <div>
                                    @for ($i = 0; $i < 3; $i++)<span class="char-box">{!! trim($dobMon[$i] ?? '') === '' ? '&nbsp;' : e($dobMon[$i]) !!}</span>@endfor
                                    <span style="padding: 0 2px;">-</span>
                                    @for ($i = 0; $i < 2; $i++)<span class="char-box">{!! trim($dobDay[$i] ?? '') === '' ? '&nbsp;' : e($dobDay[$i]) !!}</span>@endfor
                                    <span style="padding: 0 2px;">-</span>
                                    @for ($i = 0; $i < 4; $i++)<span class="char-box">{!! trim($dobYr[$i] ?? '') === '' ? '&nbsp;' : e($dobYr[$i]) !!}</span>@endfor
                                </div>
                                <div style="font-size: 5.2pt; letter-spacing: 1px; margin-top: 2px;">&nbsp;M &nbsp; O &nbsp; N &nbsp;&nbsp;&nbsp; D &nbsp; D &nbsp;&nbsp;&nbsp; Y &nbsp; Y &nbsp; Y &nbsp; Y</div>
                            </td>
                            <td style="width: 51%; vertical-align: top;">
                                <div class="lbl">PLACE OF BIRTH</div>
                                <div class="sublbl">(LUGAR NG KAPANGANAKAN)</div>
                                <div class="val-line" style="min-height: 14px;">{{ $upper($form['place_of_birth_city'] ?? '') }}</div>
                                <div style="text-align: center; font-size: 5.2pt;">CITY / MUNICIPALITY</div>
                                <div class="val-line" style="min-height: 14px;">{{ $upper($form['place_of_birth_province'] ?? '') }}</div>
                                <div style="text-align: center; font-size: 5.2pt;">PROVINCE/STATE, COUNTRY</div>
                            </td>
                        </tr>
                    </table>
                    <div style="margin-top: 4px;">
                        <div class="lbl">MOTHER'S MAIDEN NAME <span class="sublbl">(PANGALAN NG INA SA PAGKADALAGA)</span></div>
                        <div class="val-line" style="min-height: 14px;">
                            {{ $upper(trim(($form['mothers_maiden_first'] ?? '') . ' ' . ($form['mothers_maiden_middle'] ?? '') . ' ' . ($form['mothers_maiden_surname'] ?? '') . ' ' . ($form['mothers_maiden_ext'] ?? ''))) }}
                        </div>
                        <div style="font-size: 5.2pt; text-align: center;">FIRST NAME &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; MIDDLE NAME &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; SURNAME &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; EXT NAME</div>
                    </div>
                </div>

                {{-- Civil Status + Spouse + RSBSA Number --}}
                <div style="padding: 4px 6px; border-bottom: 0.8px solid #000;">
                    <div class="lbl" style="margin-bottom: 3px;">CIVIL STATUS <span class="sublbl">(Katayuang sibil)</span></div>
                    <table style="font-size: 6.8pt;">
                        <tr>
                            <td style="width: 48%; padding: 1.5px 0;">{!! $chk($civil === 'single') !!} <strong>Single</strong> (Walang asawa)</td>
                            <td style="width: 52%; padding: 1.5px 0;">{!! $chk(str_contains($civil, 'widow')) !!} <strong>Widow/er</strong> (Balo)</td>
                        </tr>
                        <tr>
                            <td style="padding: 1.5px 0;">{!! $chk($civil === 'married') !!} <strong>Married</strong> (Kasal)</td>
                            <td style="padding: 1.5px 0;">{!! $chk(str_contains($civil, 'separat')) !!} <strong>Legally Separated</strong> (Hiwalay)</td>
                        </tr>
                    </table>
                    <div style="margin-top: 4px; font-size: 6.4pt; font-weight: 700;">Name of spouse if married:</div>
                    <div class="val-line" style="min-height: 14px;">
                        {{ $upper(trim(($form['spouse_first'] ?? '') . ' ' . ($form['spouse_middle'] ?? '') . ' ' . ($form['spouse_surname'] ?? '') . ' ' . ($form['spouse_ext'] ?? ''))) }}
                    </div>
                    <div style="font-size: 5.2pt; text-align: center;">FIRST NAME &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; MIDDLE NAME &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; SURNAME &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; EXT NAME</div>

                    <table style="margin-top: 5px;">
                        <tr>
                            <td style="width: 28%; font-size: 5.8pt; font-weight: 700; line-height: 1.1;">RSBSA Number<br><span class="sublbl">(system-generated)<br>if registered:</span></td>
                            <td style="vertical-align: middle;">
                                <span class="seg-box" style="width: 24px;">{!! e($rsbsaSegs[0]) ?: '&nbsp;' !!}</span>–
                                <span class="seg-box" style="width: 24px;">{!! e($rsbsaSegs[1]) ?: '&nbsp;' !!}</span>–
                                <span class="seg-box" style="width: 24px;">{!! e($rsbsaSegs[2]) ?: '&nbsp;' !!}</span>–
                                <span class="seg-box" style="width: 34px;">{!! e($rsbsaSegs[3]) ?: '&nbsp;' !!}</span>–
                                <span class="seg-box" style="width: 58px;">{!! e($rsbsaSegs[4]) ?: '&nbsp;' !!}</span>
                            </td>
                        </tr>
                    </table>
                </div>

                {{-- Religion --}}
                <div style="padding: 5px 6px;">
                    <div class="lbl" style="margin-bottom: 3px;">RELIGION <span class="sublbl">(Relihiyon)</span></div>
                    <div style="font-size: 6.8pt;">
                        {!! $chk(str_contains($rel, 'christ') || str_contains($rel, 'catholic')) !!} <strong>Christianity</strong> &nbsp;&nbsp;
                        {!! $chk(str_contains($rel, 'islam') || str_contains($rel, 'muslim')) !!} <strong>Islam</strong> &nbsp;&nbsp;
                        {!! $chk($rel !== '' && !str_contains($rel, 'christ') && !str_contains($rel, 'catholic') && !str_contains($rel, 'islam') && !str_contains($rel, 'muslim') && $rel !== 'none') !!} <strong>Others</strong> &nbsp;&nbsp;
                        {!! $chk($rel === '' || $rel === 'none') !!} <strong>None</strong>
                    </div>
                </div>
            </td>

            {{-- RIGHT 45% --}}
            <td style="width: 45%; padding: 0; vertical-align: top;">
                {{-- Mobile Number --}}
                <div style="padding: 4px 6px; border-bottom: 0.8px solid #000;">
                    <div class="lbl" style="margin-bottom: 3px;">MOBILE NUMBER</div>
                    <div>
                        @for ($i = 0; $i < 11; $i++)
                            <span class="char-box" style="width: 17px; height: 16px; line-height: 15px;">{!! $mobileDigits[$i] === ' ' ? '&nbsp;' : e($mobileDigits[$i]) !!}</span>
                        @endfor
                    </div>
                    <div style="margin-top: 4px; font-size: 6.2pt;">
                        <strong>DO YOU OWN THE MOBILE NUMBER WRITTEN ABOVE?</strong><br>
                        <em>(Ikaw ba ang nagmamay-ari ng numero sa itaas?)</em> &nbsp;
                        {!! $chk(($form['owns_mobile'] ?? 'Yes') === 'Yes') !!} <strong>Yes</strong> &nbsp;
                        {!! $chk(($form['owns_mobile'] ?? 'Yes') === 'No') !!} <strong>No</strong>
                    </div>
                    <div style="margin-top: 3px; font-size: 6pt;">
                        <strong>If No,</strong> write the Full Name of the owner of the mobile number:
                    </div>
                    <div class="val-line" style="min-height: 13px;">{{ ($form['owns_mobile'] ?? 'Yes') === 'No' ? $upper($form['mobile_owner_name'] ?? '') : '' }}</div>
                    <div style="font-size: 5pt; text-align: center;">FIRST NAME &nbsp;&nbsp;&nbsp;&nbsp; MIDDLE NAME &nbsp;&nbsp;&nbsp;&nbsp; SURNAME &nbsp;&nbsp;&nbsp;&nbsp; EXT NAME</div>
                </div>

                {{-- Highest Formal Education --}}
                <div style="padding: 4px 6px; border-bottom: 0.8px solid #000;">
                    <div class="lbl">HIGHEST FORMAL EDUCATION</div>
                    <div class="sublbl" style="margin-bottom: 3px;">(PINAKAMATAAS NA ANTAS NG PINAG-ARALAN)</div>
                    <table style="font-size: 6.3pt;">
                        <tr>
                            <td style="width: 49%; padding: 1.5px 0;">{!! $chk(str_contains($edu, 'pre')) !!} Pre-school</td>
                            <td style="width: 51%; padding: 1.5px 0;">{!! $chk(str_contains($edu, 'senior')) !!} Senior High School (K-12)</td>
                        </tr>
                        <tr>
                            <td style="padding: 1.5px 0;">{!! $chk(str_contains($edu, 'elem')) !!} Elementary</td>
                            <td style="padding: 1.5px 0;">{!! $chk(str_contains($edu, 'college') || str_contains($edu, 'bachelor')) !!} College</td>
                        </tr>
                        <tr>
                            <td style="padding: 1.5px 0;">{!! $chk($edu === 'high_school' || $edu === 'high school' || str_contains($edu, 'non k-12')) !!} High School (non K-12)</td>
                            <td style="padding: 1.5px 0;">{!! $chk(str_contains($edu, 'post') || str_contains($edu, 'master') || str_contains($edu, 'grad')) !!} Post-graduate</td>
                        </tr>
                        <tr>
                            <td style="padding: 1.5px 0;">{!! $chk(str_contains($edu, 'junior')) !!} Junior High School (K-12)</td>
                            <td style="padding: 1.5px 0;">{!! $chk(str_contains($edu, 'voc') || str_contains($edu, 'tech')) !!} Vocational &nbsp; {!! $chk($edu === '' || str_contains($edu, 'none')) !!} None</td>
                        </tr>
                    </table>
                </div>

                {{-- Submitted Valid Proof of Identity --}}
                <div style="padding: 4px 6px;">
                    <div class="lbl">SUBMITTED VALID PROOF OF IDENTITY</div>
                    <div class="sublbl" style="margin-bottom: 3px;">(ISINUMITENG KATIBAYAN NG PAGKATAO)</div>
                    <div style="font-size: 6.2pt;">
                        <strong>ID/Document Type:</strong>
                        <span style="border-bottom: 0.8px solid #000; padding: 0 8px; font-weight: 700;">{{ $upper($form['valid_id_type'] ?? '') }}</span>
                    </div>
                    <div class="sublbl" style="font-style: italic; margin: 2px 0 3px 0;">Refer to the list at the back (Tingnan ang listahan sa likod)</div>
                    <div style="font-size: 6.2pt;">
                        <strong>ID/Document Number:</strong>
                        <span style="border-bottom: 0.8px solid #000; padding: 0 8px; font-weight: 700;">{{ $upper($form['valid_id_number'] ?? '') }}</span>
                    </div>
                </div>
            </td>
        </tr>
    </table>

    {{-- IP / PWD / 4Ps Row --}}
    <table style="border-top: 0.8px solid #000;">
        <tr>
            <td class="cell" style="width: 55%;">
                <div class="lbl">PART OF INDIGENOUS CULTURAL COMMUNITY (ICC) / INDIGENOUS PEOPLES (IPs)</div>
                <div style="margin-top: 3px; font-size: 6.5pt;">
                    {!! $chk(($form['is_ip'] ?? 'No') === 'Yes') !!} Yes &nbsp;
                    {!! $chk(($form['is_ip'] ?? 'No') !== 'Yes') !!} No &nbsp;&nbsp;
                    <strong>If Yes, name of ICC/IP:</strong>
                    <span style="border-bottom: 0.8px solid #000; padding: 0 10px; font-weight: 700;">{{ ($form['is_ip'] ?? 'No') === 'Yes' ? $upper($form['ip_group'] ?? '') : '' }}</span>
                </div>
            </td>
            <td class="cell" style="width: 22%;">
                <div class="lbl">PERSON WITH DISABILITY (PWD)</div>
                <div style="margin-top: 3px; font-size: 6.5pt;">
                    {!! $chk(($form['is_pwd'] ?? 'No') === 'Yes') !!} Yes &nbsp;&nbsp;
                    {!! $chk(($form['is_pwd'] ?? 'No') !== 'Yes') !!} No
                </div>
            </td>
            <td class="cell" style="width: 23%;">
                <div class="lbl">4Ps BENEFICIARY</div>
                <div style="font-size: 5.2pt;">(DSWD Pantawid Pamilyang Pilipino Program)</div>
                <div style="margin-top: 2px; font-size: 6.5pt;">
                    {!! $chk(($form['is_4ps'] ?? 'No') === 'Yes') !!} Yes &nbsp;&nbsp;
                    {!! $chk(($form['is_4ps'] ?? 'No') !== 'Yes') !!} No
                </div>
            </td>
        </tr>
    </table>

    {{-- Organizations --}}
    <table>
        <tr>
            <td class="cell" style="padding: 4px 6px;">
                <div class="lbl" style="margin-bottom: 3px;">MEMBERSHIP IN FARMERS OR IRRIGATORS ASSOCIATION / COOPERATIVE / ORGANIZATION: FCA/IA/Organization Names:</div>
                <table>
                    <tr>
                        <td style="width: 33.3%; padding-right: 5px;"><div class="addr-box addr-gray" style="min-height: 17px;">1 &nbsp; {{ $upper($form['org_1'] ?? '') }}</div></td>
                        <td style="width: 33.3%; padding-right: 5px;"><div class="addr-box addr-gray" style="min-height: 17px;">2 &nbsp; {{ $upper($form['org_2'] ?? '') }}</div></td>
                        <td style="width: 33.3%;"><div class="addr-box addr-gray" style="min-height: 17px;">3 &nbsp; {{ $upper($form['org_3'] ?? '') }}</div></td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    {{-- PART 2: LIVELIHOOD PROFILE --}}
    <div class="section-bar">PART 2: LIVELIHOOD PROFILE</div>
    <table>
        <tr>
            <td style="width: 23%; padding: 6px 6px; vertical-align: top;">
                <div style="font-size: 6.8pt; font-weight: 800;">{!! $chk($liv === '' || (str_contains($liv, 'farmer') && !str_contains($liv, 'worker'))) !!} FARMER (MAGSASAKA)</div>
                <div style="font-size: 5.6pt; font-style: italic; margin-top: 3px;">
                    If you are a FARMER, proceed to PART 3 (Kung ikaw ay MAGSASAKA, sagutan ang PART 3).
                </div>
            </td>
            <td style="width: 57%; padding: 6px 6px; vertical-align: top;">
                <div style="font-size: 6.8pt; font-weight: 800;">
                    {!! $chk(str_contains($liv, 'worker') || str_contains($liv, 'labor')) !!} FARM WORKER (MANGGAGAWA SA SAKAHAN)
                    &nbsp;&nbsp;&nbsp;
                    {!! $chk(str_contains($liv, 'fish')) !!} FISHER (MANGINGISDA)
                </div>
                <div style="font-size: 5.6pt; font-style: italic; margin-top: 3px;">
                    If you are a FARM WORKER or FISHER, kindly request a CERTIFICATION AS FARM WORKER/FISHER from the City/Municipal Agriculture Office (Mag-request ng SERTIPIKASYON BILANG MANGGAGAWA SA SAKAHAN / MANGINGISDA mula sa City/Municipal Agriculture Office).
                </div>
            </td>
            <td style="width: 20%; padding: 6px 6px; vertical-align: top;">
                <div style="font-size: 6.8pt; font-weight: 800;">{!! $chk(str_contains($liv, 'youth')) !!} AGRI-YOUTH</div>
                <div style="font-size: 5.6pt; font-style: italic; margin-top: 3px;">
                    If you are an AGRI-YOUTH proceed to PART 4 (Kung ikaw ay AGRI-YOUTH, sagutan ang PART 4).
                </div>
            </td>
        </tr>
    </table>

    {{-- Client's Copy Stub --}}
    <div class="stub-wrap">
        <table>
            <tr>
                <td style="width: 58%; vertical-align: top; padding-right: 8px;">
                    <table>
                        <tr>
                            <td style="width: 38px; vertical-align: middle;">
                                @if (file_exists($logoPath))
                                    <img src="{{ $logoPath }}" alt="DA Logo" style="width: 34px; height: 34px;">
                                @endif
                            </td>
                            <td style="vertical-align: middle; padding-left: 4px;">
                                <div style="font-size: 6.5pt; font-weight: 700;">REGISTRY SYSTEM FOR BASIC SECTORS IN AGRICULTURE</div>
                                <div style="font-size: 10pt; font-weight: 900;">RSBSA Enrollment Stub: Client's Copy</div>
                            </td>
                        </tr>
                    </table>
                    <table style="margin-top: 8px;">
                        <tr>
                            <td style="width: 32%; font-size: 6.5pt; font-weight: 800;">NAME OF ENROLLEE:</td>
                            <td>
                                <div class="val-line" style="min-height: 13px;">{{ $fullNameUpper }}</div>
                                <div style="font-size: 5pt; text-align: center;">FIRST NAME &nbsp;&nbsp;&nbsp;&nbsp; MIDDLE NAME &nbsp;&nbsp;&nbsp;&nbsp; SURNAME &nbsp;&nbsp;&nbsp;&nbsp; EXT NAME</div>
                            </td>
                        </tr>
                        <tr>
                            <td style="font-size: 6pt; font-weight: 800; padding-top: 6px; line-height: 1.1;">TRANSACTION CODE<br>(SYSTEM-GENERATED):</td>
                            <td style="padding-top: 6px;">
                                <div class="val-line" style="min-height: 13px;">{{ $upper($form['transaction_code'] ?? $farmer->lfid ?? '') }}</div>
                            </td>
                        </tr>
                    </table>
                </td>
                <td style="width: 28%; vertical-align: middle; padding-right: 6px;">
                    <div class="finder-box">
                        Gamitin ang <strong>RSBSA Finder</strong> upang malaman kung ikaw ay matagumpay nang naka-rehistro sa RSBSA. Gamit ang Internet, puntahan ang website:<br>
                        <div style="text-align: center; font-weight: 800; font-size: 7pt; margin: 3px 0;">finder-rsbsa.da.gov.ph</div>
                        Maaari ring i-scan ang QR code sa kanan.
                    </div>
                </td>
                <td style="width: 14%; text-align: center; vertical-align: middle;">
                    @if ($qrPath && str_ends_with(strtolower($qrPath), '.svg'))
                        <img src="data:image/svg+xml;base64,{{ base64_encode(file_get_contents($qrPath)) }}" alt="QR" style="width: 68px; height: 68px; border: 0.8px solid #000; padding: 2px;">
                    @else
                        <div style="width: 68px; height: 68px; border: 0.8px solid #000; margin: 0 auto; line-height: 66px; font-size: 6pt; font-weight: 700;">QR CODE</div>
                    @endif
                </td>
            </tr>
        </table>
    </div>
</div>
<div class="not-for-sale">THIS OFFICIAL RSBSA ENROLLMENT FORM IS NOT FOR SALE</div>

{{-- ════════════════════════════════════════════════════════════════════════
     PAGE 2
════════════════════════════════════════════════════════════════════════ --}}
<div class="page-break"></div>

<div class="form-border">
    {{-- Page 2 Header --}}
    <table>
        <tr>
            <td style="padding: 4px 7px;">
                <table>
                    <tr>
                        <td style="width: 44px; vertical-align: middle;">
                            @if (file_exists($logoPath))
                                <img src="{{ $logoPath }}" alt="DA Logo" style="width: 38px; height: 38px;">
                            @endif
                        </td>
                        <td style="vertical-align: middle; padding-left: 4px;">
                            <div style="font-size: 7.5pt; font-weight: 700;">REGISTRY SYSTEM FOR BASIC SECTORS IN AGRICULTURE</div>
                            <div style="font-size: 13pt; font-weight: 900;">RSBSA Enrollment Form</div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    {{-- PART 3: FARM PARCEL INFORMATION --}}
    <div class="section-bar">PART 3: FARM PARCEL INFORMATION</div>

    <table>
        <thead class="parcel-hdr">
            <tr>
                <th style="width: 40%;">FARM PARCEL DESCRIPTION</th>
                <th style="width: 12%;">CROPPING SCHEDULE<br><span style="font-weight:400; text-transform:none;">(Ex: Jan-Mar)</span></th>
                <th style="width: 16%;">COMMODITY</th>
                <th style="width: 8%;">SIZE (HA)</th>
                <th style="width: 8%;">NO. OF HEADS<br>/TREES</th>
                <th style="width: 10%;">FARM TYPE<br><span style="font-weight:400; font-size:5pt; text-transform:none;">(Refer to the list below; tingnan ang listahan sa ibaba)</span></th>
                <th style="width: 6%;">Organic<br>Agri?<br>(Y/N)</th>
            </tr>
        </thead>
        <tbody>
            @for ($i = 0; $i < 3; $i++)
                @php
                    $p = $parcels[$i] ?? [];
                    $own = strtolower((string) ($p['ownership_type'] ?? ''));
                    $pRsbsa = preg_replace('/[^A-Za-z0-9]/', '', strtoupper((string) ($p['owner_rsbsa_number'] ?? '')));
                    $pFarmType = !empty($p['commodity']) || !empty($p['total_area_ha']) ? $mapFarmType($p['farm_type'] ?? '') : '';
                @endphp
                {{-- Row 1 of parcel (primary crop) --}}
                <tr>
                    <td class="cell" rowspan="6" style="padding: 3px 4px; vertical-align: top;">
                        <table>
                            <tr>
                                <td style="width: 14px; font-weight: 900; font-size: 10pt; vertical-align: middle; text-align: center; border-right: 0.7px solid #999;">{{ $i + 1 }}</td>
                                <td style="padding-left: 5px; font-size: 5.9pt; line-height: 1.25;">
                                    <table>
                                        <tr>
                                            <td style="width: 28%; font-weight: 800; vertical-align: top;">FARM<br>LOCATION:</td>
                                            <td>
                                                <div style="background: #eceef1; border-bottom: 0.7px solid #000; min-height: 11px; padding: 1px 3px; font-weight: 700;">{{ $upper($p['barangay'] ?? '') }}</div>
                                                <div style="text-align: center; font-size: 4.8pt;">BARANGAY</div>
                                            </td>
                                        </tr>
                                    </table>
                                    <div style="background: #eceef1; border-bottom: 0.7px solid #000; min-height: 11px; padding: 1px 3px; font-weight: 700; margin-top: 2px;">{{ $upper($p['municipality_province'] ?? '') }}</div>
                                    <div style="text-align: center; font-size: 4.8pt;">CITY/MUNICIPALITY, PROVINCE</div>

                                    <div style="margin-top: 3px;"><strong>TOTAL PARCEL AREA (Ha):</strong> <span style="border-bottom: 0.7px solid #000; padding: 0 12px; font-weight: 700;">{{ $p['total_area_ha'] ?? '' }}</span> ha</div>
                                    <div style="margin-top: 2px;">Within Ancestral Domain (AD) &nbsp; {!! $chk(($p['within_ancestral_domain'] ?? '') === 'Yes') !!} Yes &nbsp; {!! $chk(($p['within_ancestral_domain'] ?? '') === 'No') !!} No</div>
                                    <div style="margin-top: 2px;">Agrarian Reform Beneficiary (ARB) &nbsp; {!! $chk(($p['is_arb'] ?? '') === 'Yes') !!} Yes &nbsp; {!! $chk(($p['is_arb'] ?? '') === 'No') !!} No</div>

                                    <div style="margin-top: 3px;"><strong>Submitted Proof of Land Ownership¹/ Farming Agreement²</strong></div>
                                    <div style="font-size: 5pt; font-style: italic;">(Refer to the list below; tingnan ang listahan sa ibaba):</div>
                                    <div style="border-bottom: 0.7px solid #000; min-height: 11px; font-weight: 700;">{{ $upper($p['ownership_doc_code'] ?? '') }}</div>

                                    <div style="margin-top: 3px; font-weight: 800;">Type of Ownership/Tenure:</div>
                                    <table style="font-size: 5.8pt;">
                                        <tr>
                                            <td style="width: 55%;">{!! $chk(str_contains($own, 'owner')) !!} Registered Owner</td>
                                            <td style="width: 45%;">{!! $chk(str_contains($own, 'lessee') || str_contains($own, 'lease')) !!} Lessee</td>
                                        </tr>
                                        <tr>
                                            <td>{!! $chk(str_contains($own, 'tenant')) !!} Tenant</td>
                                            <td>{!! $chk($own !== '' && !str_contains($own, 'owner') && !str_contains($own, 'tenant') && !str_contains($own, 'lessee') && !str_contains($own, 'lease')) !!} Others</td>
                                        </tr>
                                    </table>

                                    <div style="margin-top: 3px;"><strong>Name of Land Owner:</strong> <span style="border-bottom: 0.7px solid #000; padding: 0 6px; font-weight: 700;">{{ $upper($p['land_owner_name'] ?? '') }}</span></div>
                                    <div style="font-size: 4.6pt; text-align: right; padding-right: 12px;">FIRST NAME &nbsp;&nbsp;&nbsp; SURNAME &nbsp;&nbsp;&nbsp; EXT NAME</div>

                                    <div style="margin-top: 2px;"><strong>RSBSA Number</strong> <span style="font-size: 4.8pt;">(system-generated):</span> <span style="font-weight: 700;">{{ $pRsbsa ?: '' }}</span></div>
                                </td>
                            </tr>
                        </table>
                    </td>
                    <td class="cell" style="height: 22px; text-align: center; font-weight: 700;">{{ $upper($p['cropping_schedule'] ?? '') }}</td>
                    <td class="cell" style="text-align: center; font-weight: 700;">{{ $upper($p['commodity'] ?? '') }}</td>
                    <td class="cell" style="text-align: center; font-weight: 700;">{{ $p['size_ha'] ?? '' }}</td>
                    <td class="cell" style="text-align: center;">{{ $p['no_of_heads_trees'] ?? '' }}</td>
                    <td class="cell" style="text-align: center; font-weight: 700;">{{ $pFarmType }}</td>
                    <td class="cell" style="text-align: center; font-weight: 700;">{{ $upper($p['organic_agri'] ?? '') }}</td>
                </tr>
                {{-- Row 2 & 3 (extra commodity rows) --}}
                <tr>
                    <td class="cell" style="height: 20px;">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td>
                </tr>
                <tr>
                    <td class="cell" style="height: 20px;">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td>
                </tr>
                {{-- Row 4: Intercropping divider --}}
                <tr>
                    <td colspan="6" class="intercrop-bar">For intercropping, use the row below</td>
                </tr>
                {{-- Row 5 & 6 (intercropping rows) --}}
                <tr>
                    <td class="cell" style="height: 19px;">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td>
                </tr>
                <tr>
                    <td class="cell" style="height: 19px;">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td><td class="cell">&nbsp;</td>
                </tr>
                {{-- Rotational Tiller & Remarks Row --}}
                <tr>
                    <td colspan="7" style="padding: 0; border: 0.8px solid #000;">
                        <table>
                            <tr>
                                <td class="tiller-bar" style="width: 17%; border: none; border-right: 0.8px solid #000;">ROTATIONAL TILLER:</td>
                                <td style="width: 49%; padding: 2px 5px; font-size: 5.8pt; border-right: 0.8px solid #000;">
                                    <strong>FULL NAME:</strong> {{ $upper($p['rotational_tiller_name'] ?? '') }}<br>
                                    <strong>RSBSA Number (system-generated):</strong> {{ $upper($p['rotational_tiller_rsbsa'] ?? '') }}
                                </td>
                                <td class="tiller-bar" style="width: 10%; border: none; border-right: 0.8px solid #000;">REMARKS:</td>
                                <td style="width: 24%; padding: 2px 5px; font-size: 6pt;">{{ $upper($p['remarks'] ?? '') }}</td>
                            </tr>
                        </table>
                    </td>
                </tr>
            @endfor
        </tbody>
    </table>

    {{-- Reference Lists (Exact Template Columns) --}}
    <table>
        <tr>
            <td class="ref-box" style="width: 34%;">
                <div style="font-weight: 800; font-size: 6pt; margin-bottom: 2px;">ACCEPTED PROOF OF IDENTITY (ID/DOCUMENT)</div>
                <table>
                    <tr>
                        <td style="width: 50%; vertical-align: top;">
                            • Birth Certificate<br>
                            • PhilID/National ID/E-PhilID<br>
                            • Passport<br>
                            • Driver's License<br>
                            • e-Card / UMID<br>
                            • SSS ID<br>
                            • PRC ID<br>
                            • IBP ID<br>
                            • NBI Clearance<br>
                            • Voter's ID
                        </td>
                        <td style="width: 50%; vertical-align: top;">
                            • TIN ID<br>
                            • Pag-IBIG ID<br>
                            • Senior Citizen ID<br>
                            • PWD ID<br>
                            • Solo Parent ID<br>
                            • 4Ps ID<br>
                            • Postal ID<br>
                            • PhilHealth ID<br>
                            • City/Municipal/Barangay ID<br>
                            • Employee/School ID
                        </td>
                    </tr>
                </table>
            </td>
            <td class="ref-box" style="width: 48%;">
                <div style="font-weight: 800; font-size: 6pt; margin-bottom: 2px;">ACCEPTED PROOF OF LAND OWNERSHIP¹ / FARMING AGREEMENT² (DOCUMENT)</div>
                <table>
                    <tr>
                        <td style="width: 48%; vertical-align: top; padding-right: 4px;">
                            (a) Certificate of Land Transfer<br>
                            (b) Emancipation Patent<br>
                            (c) Individual Certificate of Land Ownership Award (CLOA)<br>
                            (d) Collective CLOA<br>
                            (e) Co-ownership CLOA<br>
                            (f) Agricultural sales patent<br>
                            (g) Homestead patent
                        </td>
                        <td style="width: 52%; vertical-align: top;">
                            (h) Free Patent<br>
                            (i) Certificate of Title or Regular Title<br>
                            (j) Certificate of Ancestral Domain Title<br>
                            (k) Certificate of Ancestral Land Title<br>
                            (l) Tax Declaration<br>
                            (m) Others (e.g. Barangay Certification, Lease or Tenancy Agreement)<br>
                            <em>¹ - for Registered Owners &nbsp; ² - for Tenants, Lessees, Others</em>
                        </td>
                    </tr>
                </table>
            </td>
            <td class="ref-box" style="width: 18%;">
                <div style="font-weight: 800; font-size: 6pt; margin-bottom: 2px; text-align: center;">FARM TYPE</div>
                1 - Irrigated<br>
                2 - Rainfed Upland<br>
                3 - Rainfed Lowland<br>
                4 - Urban/Peri-Urban<br>
                5 - Nursery<br>
                N/A - Not Applicable (for fisheries)
            </td>
        </tr>
    </table>

    {{-- PART 4: CONSENT FORM AND DATA PRIVACY NOTICE --}}
    <div class="section-bar">PART 4: CONSENT FORM AND DATA PRIVACY NOTICE</div>
    <div style="background: #eceef1; padding: 5px 8px; font-size: 6.2pt; text-align: center; border-bottom: 0.8px solid #000;">
        I hereby declare that all information indicated in this form are true, correct and complete, and that they may be used by the Department of Agriculture for the purposes of registration to the RSBSA and other legitimate interests of the Department pursuant to its mandates. I am fully aware that I can be held liable for any misdeclaration or intentional omission made herein pursuant to applicable laws and regulations.<br>
        Furthermore, I hereby give consent to the Department of Agriculture to conduct validation activities on my declared farm parcels through the RSBSA Georeferencing Activity.
    </div>

    {{-- Registrant Signature --}}
    <table>
        <tr>
            <td class="cell" style="width: 22%; height: 22px; text-align: center; font-weight: 700; vertical-align: bottom;">{{ $form['date_signed'] ?? now()->format('Y-m-d') }}</td>
            <td class="cell" style="width: 44%; text-align: center; font-weight: 700; vertical-align: bottom;">{{ $fullNameUpper }}</td>
            <td class="cell" style="width: 34%;">&nbsp;</td>
        </tr>
        <tr style="background: #d9dcdf;">
            <td class="cell" style="text-align: center; font-weight: 800; font-size: 6.4pt; padding: 2px;">DATE</td>
            <td class="cell" style="text-align: center; font-weight: 800; font-size: 6.4pt; padding: 2px;">PRINTED NAME OF REGISTRANT</td>
            <td class="cell" style="text-align: center; font-weight: 800; font-size: 6.4pt; padding: 2px;">SIGNATURE / THUMBMARK</td>
        </tr>
    </table>

    {{-- Verified True and Correct By --}}
    <div style="padding: 4px 6px 2px 6px; font-size: 6.8pt; font-weight: 800;">VERIFIED TRUE AND CORRECT BY:</div>
    <table style="margin-bottom: 4px;">
        <tr>
            <td style="width: 29%; padding: 0 5px; vertical-align: top;">
                <div class="sig-line">{{ $upper($form['barangay_chairperson'] ?? '') }}</div>
                <div style="font-size: 4.8pt; text-align: center; color: #444; margin-top: 1px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                <div style="font-size: 5pt; text-align: center; font-weight: 700; line-height: 1.15;">
                    Barangay Chairperson / IA President / ICC/IPS Leader/Elder (IPs)/ C/Mun Veterinarian (Livestock)/ Mill District Officer (Sugarcane)/ C/MARO (ARBs)
                </div>
            </td>
            <td style="width: 25%; padding: 0 5px; vertical-align: top;">
                <div class="sig-line">{{ $upper($form['cafc_mafc_chairperson'] ?? '') }}</div>
                <div style="font-size: 4.8pt; text-align: center; color: #444; margin-top: 1px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                <div style="font-size: 5.2pt; text-align: center; font-weight: 700;">
                    City/Municipal Agri-Fishery Council (C/MAFC) Chairperson
                </div>
            </td>
            <td style="width: 23%; padding: 0 5px; vertical-align: top;">
                <div class="sig-line">{{ $upper($form['city_municipal_agriculturist'] ?? '') }}</div>
                <div style="font-size: 4.8pt; text-align: center; color: #444; margin-top: 1px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                <div style="font-size: 5.2pt; text-align: center; font-weight: 700;">
                    City/Municipal Agriculturist (C/MA)<br><span style="font-weight: 400; font-style: italic;">required</span>
                </div>
            </td>
            <td style="width: 23%; padding: 0 5px; vertical-align: top;">
                <div class="sig-line">{{ $upper($form['enumerator'] ?? '') }}</div>
                <div style="font-size: 4.8pt; text-align: center; color: #444; margin-top: 1px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                <div style="font-size: 5.2pt; text-align: center; font-weight: 700;">
                    Enumerator (if administered)<br><span style="font-weight: 400; font-style: italic;">required</span>
                </div>
            </td>
        </tr>
    </table>

    {{-- Data Privacy Notice --}}
    <div class="privacy-hdr">DATA PRIVACY NOTICE</div>
    <div style="padding: 4px 7px; font-size: 5.4pt; text-align: center; line-height: 1.25;">
        The Department of Agriculture (DA) commits to uphold your rights to privacy as a data subject under the Data Privacy Act of 2012 (DPA). In this regard, the DA shall strictly implement controls and measures compliant to the DPA, its IRR, and the Circulars issued by the National Privacy Commission. All personal information collected through this Form shall be used for purposes of documentation, planning, and policy-making, reporting and other connected processes in availing of agri-fishery related interventions. Your information is retained for the duration necessary for the aforesaid purposes, complying with applicable laws and regulations. Personal data processed is not shared with any other party, unless such disclosure is allowed under the DPA. As a data subject, you have the right to reasonable access to personal data, correction of inaccuracies, deletion of information, objection to processing, data portability, claim for compensation for harm caused by misuse, and the option to file a complaint with the NPC for violation of privacy rights.<br>
        For any data privacy-related concerns, you may contact the Data Privacy Officer at <strong>dpo@da.gov.ph</strong>.
    </div>
</div>
<div class="not-for-sale">THIS OFFICIAL RSBSA ENROLLMENT FORM IS NOT FOR SALE</div>

</body>
</html>
