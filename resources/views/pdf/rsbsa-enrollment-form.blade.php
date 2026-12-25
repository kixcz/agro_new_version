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
    $enrollType = strtolower(trim((string) ($farmer->enrollment_type ?? 'new')));

    $adminDate = trim((string) ($form['date_signed'] ?? $farmer->enrollment_updated_at ?? now()->format('Y-m-d')));
    $adminDigits = $adminDate ? date('mdY', strtotime($adminDate)) : str_repeat(' ', 8);

    $dobRaw = trim((string) ($form['date_of_birth'] ?? $farmer->birthdate ?? ''));
    $dobDigits = $dobRaw ? date('mdY', strtotime($dobRaw)) : str_repeat(' ', 8);

    $mobileRaw = trim((string) ($form['mobile_number'] ?? $farmer->contact_number ?? ''));
    $landlineRaw = trim((string) ($farmer->landline_number ?? ''));

    $emergDigits = preg_replace('/\D+/', '', (string) ($farmer->emergency_contact_number ?? ''));
    $emergDigits = str_pad(substr($emergDigits, 0, 11), 11, ' ');

    $refRaw = preg_replace('/[^A-Za-z0-9]/', '', strtoupper((string) ($form['rsbsa_number'] ?? $farmer->rsbsa_number ?? $farmer->lfid ?? '')));
    $refChars = str_pad(substr($refRaw, 0, 15), 15, ' ');

    $spouseFull = $upper(trim(implode(' ', array_filter([
        $form['spouse_first'] ?? $farmer->spouse_first_name ?? '',
        $form['spouse_middle'] ?? $farmer->spouse_middle_name ?? '',
        $form['spouse_surname'] ?? $farmer->spouse_surname ?? '',
        $form['spouse_ext'] ?? $farmer->spouse_extension_name ?? '',
    ]))));
    $motherFull = $upper(trim(implode(' ', array_filter([
        $form['mothers_maiden_first'] ?? '',
        $form['mothers_maiden_middle'] ?? '',
        $form['mothers_maiden_surname'] ?? '',
        $form['mothers_maiden_ext'] ?? '',
    ]))));
    $hhHeadName = $upper(trim(implode(' ', array_filter([
        $farmer->household_head_first_name ?? '',
        $farmer->household_head_middle_name ?? '',
        $farmer->household_head_surname ?? '',
        $farmer->household_head_extension_name ?? '',
    ]))));
    $emergName = $upper(trim(implode(' ', array_filter([
        $farmer->emergency_contact_first_name ?? '',
        $farmer->emergency_contact_middle_name ?? '',
        $farmer->emergency_contact_last_name ?? '',
        $farmer->emergency_contact_extension_name ?? '',
    ]))));

    $isHhHead = (bool) ($farmer->is_household_head ?? false);
    $isPwd = strtolower(trim((string) ($form['is_pwd'] ?? ($farmer->is_pwd ? 'yes' : 'no')))) === 'yes';
    $is4ps = strtolower(trim((string) ($form['is_4ps'] ?? ($farmer->is_4ps_beneficiary ? 'yes' : 'no')))) === 'yes';
    $isIp = strtolower(trim((string) ($form['is_ip'] ?? ($farmer->is_ip ? 'yes' : 'no')))) === 'yes';
    $ipGroup = $upper($form['ip_group'] ?? $farmer->ip_specify ?? '');

    $govIdType = $upper($form['valid_id_type'] ?? $farmer->government_id_type ?? '');
    $govIdNum = $upper($form['valid_id_number'] ?? $farmer->government_id_number ?? '');
    $hasGovId = $govIdType !== '' || $govIdNum !== '';

    $orgJoined = $upper(implode(', ', array_filter([
        $form['org_1'] ?? '',
        $form['org_2'] ?? '',
        $form['org_3'] ?? '',
    ])));
    $hasOrg = $orgJoined !== '';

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

    $parcels = $form['parcels'] ?? [];
    $actualParcelCount = collect($parcels)->filter(fn ($p) => !empty($p['barangay']) || !empty($p['commodity']) || !empty($p['total_area_ha']))->count();
    while (count($parcels) < 3) {
        $parcels[] = [];
    }

    $mapFarmType = static function ($raw): string {
        $v = strtolower(trim((string) $raw));
        if ($v === '') return '';
        if ($v === '1' || str_contains($v, 'irrigat')) return '1';
        if ($v === '2' || str_contains($v, 'upland')) return '2';
        if ($v === '3' || str_contains($v, 'lowland')) return '3';
        return strtoupper((string) $raw);
    };

    $fullNameUpper = $upper(trim(
        ($form['first_name'] ?? $farmer->first_name ?? '') . ' ' .
        ($form['middle_name'] ?? $farmer->middle_name ?? '') . ' ' .
        ($form['surname'] ?? $farmer->last_name ?? '') . ' ' .
        ($form['extension_name'] ?? $farmer->extension_name ?? '')
    ));

    $dateSignedFormatted = $adminDate ? date('m/d/Y', strtotime($adminDate)) : '';

    $farmerAct = strtolower((string) ($farmer->farmer_farming_activity ?? ''));
    $farmerComms = strtolower((string) ($farmer->farmer_commodities ?? ''));
    $parcelComms = strtolower(implode(' ', array_column($parcels, 'commodity')));
    $hasRice = str_contains($farmerAct, 'rice') || str_contains($farmerComms, 'rice') || str_contains($parcelComms, 'rice') || str_contains($parcelComms, 'palay');
    $hasCorn = str_contains($farmerAct, 'corn') || str_contains($farmerComms, 'corn') || str_contains($parcelComms, 'corn');
    $otherCrops = trim((string) collect($parcels)->pluck('commodity')->filter(fn ($c) => $c && !str_contains(strtolower($c), 'rice') && !str_contains(strtolower($c), 'palay') && !str_contains(strtolower($c), 'corn'))->unique()->implode(', '));

    $aniBadgeSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="36" viewBox="0 0 116 46"><path d="M6,16 Q34,2 60,12 Q86,22 110,6 L106,32 Q80,44 54,34 Q28,24 4,40 Z" fill="#222222"/><text x="58" y="21" text-anchor="middle" font-family="Arial,sans-serif" font-size="8" font-weight="bold" font-style="italic" fill="#ffffff">Masaganang ANI</text><text x="58" y="31" text-anchor="middle" font-family="Arial,sans-serif" font-size="8" font-weight="bold" font-style="italic" fill="#ffffff">Mataas na KITA</text></svg>';
    $aniBadgeUri = 'data:image/svg+xml;base64,' . base64_encode($aniBadgeSvg);
@endphp
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>ANI AT KITA RSBSA Enrollment Form (03-2021) - {{ $fullNameUpper }}</title>
    <style>
        @page {
            size: 8.5in 13in;
            margin: 0.22in 0.30in 0.20in 0.30in;
        }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            padding: 0;
            font-family: Arial, Helvetica, sans-serif;
            font-size: 7pt;
            color: #000000;
            background: #ffffff;
            line-height: 1.24;
        }
        table { border-collapse: collapse; width: 100%; }
        .page-break { page-break-before: always; }

        .rev-tag {
            text-align: right;
            font-size: 6.5pt;
            font-weight: 400;
            margin-bottom: 2px;
        }
        .outer-box {
            border: 1.2px solid #000000;
        }
        .black-bar {
            background: #1a1a1a;
            color: #ffffff;
            font-weight: 800;
            font-size: 7.8pt;
            padding: 2.5px 6px;
            text-transform: uppercase;
            letter-spacing: 0.2px;
        }
        .b-top { border-top: 0.9px solid #000; }
        .b-bot { border-bottom: 0.9px solid #000; }
        .b-right { border-right: 0.9px solid #000; }
        .b-left { border-left: 0.9px solid #000; }

        .lbl {
            font-size: 6.6pt;
            font-weight: 800;
            text-transform: uppercase;
        }
        .sub {
            font-size: 5.5pt;
            font-weight: 700;
            text-transform: uppercase;
            text-align: center;
        }
        .uline {
            border-bottom: 0.75px solid #000;
            min-height: 15px;
            font-size: 7.6pt;
            font-weight: 700;
            padding: 2px 3px 0.5px 3px;
            text-transform: uppercase;
        }
        .rect-box {
            border: 0.85px solid #000;
            min-height: 17px;
            font-size: 7.4pt;
            font-weight: 700;
            padding: 2px 4px;
            text-transform: uppercase;
            background: #ffffff;
        }
        .cb {
            display: inline-block;
            width: 9.5px;
            height: 9.5px;
            border: 0.85px solid #000;
            text-align: center;
            line-height: 9px;
            font-size: 7pt;
            font-weight: 800;
            vertical-align: middle;
            margin-right: 2.5px;
            background: #ffffff;
            color: #000000;
        }
        .cb-sm {
            display: inline-block;
            width: 8px;
            height: 8px;
            border: 0.75px solid #000;
            text-align: center;
            line-height: 7.5px;
            font-size: 6pt;
            font-weight: 800;
            vertical-align: middle;
            margin-right: 2px;
            background: #ffffff;
            color: #000000;
        }
        .dbox {
            display: inline-block;
            width: 13px;
            height: 14px;
            border: 0.75px solid #000;
            text-align: center;
            line-height: 13.5px;
            font-size: 7pt;
            font-weight: 700;
            vertical-align: middle;
            margin-right: -0.75px;
            background: #fff;
        }
        .dbox-sm {
            display: inline-block;
            width: 11px;
            height: 12.5px;
            border: 0.7px solid #000;
            text-align: center;
            line-height: 12px;
            font-size: 6.5pt;
            font-weight: 700;
            vertical-align: middle;
            margin-right: -0.7px;
            background: #fff;
        }
        .dash-s {
            display: inline-block;
            width: 6px;
            text-align: center;
            font-weight: 700;
            font-size: 6.5pt;
            vertical-align: middle;
        }
        .cut-wrap {
            margin: 8px 0 6px 0;
            position: relative;
        }
        .cut-line {
            border-top: 1.2px dashed #000;
            width: 100%;
        }
        .not-for-sale {
            text-align: center;
            font-size: 8.5pt;
            font-weight: 800;
            letter-spacing: 0.4px;
            margin-top: 4px;
        }
        /* Page 2 parcel table */
        .p-tbl th {
            border: 0.85px solid #000;
            background: #ffffff;
            font-size: 6.2pt;
            font-weight: 800;
            text-align: center;
            padding: 4px 2px;
            vertical-align: middle;
        }
        .p-tbl td {
            border: 0.85px solid #000;
            padding: 2.5px 4px;
            vertical-align: top;
        }
        .sig-cell {
            text-align: center;
            vertical-align: bottom;
            padding: 3px 6px;
        }
        .sig-line {
            border-bottom: 0.85px solid #000;
            height: 26px;
            font-size: 7pt;
            font-weight: 700;
            text-transform: uppercase;
            padding-top: 12px;
        }
    </style>
</head>
<body>

{{-- ════════════════════════════════════════════════════════════════════════
     PAGE 1: ANI AT KITA RSBSA ENROLLMENT FORM (REVISED VERSION: 03-2021)
════════════════════════════════════════════════════════════════════════ --}}
<div class="rev-tag">REVISED VERSION: 03-2021</div>

<div class="outer-box">
    {{-- HEADER ROW --}}
    <table>
        <tr>
            <td style="width: 76%; padding: 6px 8px 5px 8px; border-right: 1px solid #000; vertical-align: top;">
                <table>
                    <tr>
                        <td style="width: 62px; vertical-align: middle;">
                            @if (file_exists($logoPath))
                                <img src="{{ $logoPath }}" alt="DA Logo" style="width: 56px; height: 56px; display: block;">
                            @endif
                        </td>
                        <td style="vertical-align: middle; padding-left: 6px;">
                            <div style="font-size: 16.5pt; font-weight: 800; line-height: 1.02; letter-spacing: 0.3px;">ANI AT KITA</div>
                            <div style="font-size: 18pt; font-weight: 800; line-height: 1.02; letter-spacing: 0.2px;">RSBSA ENROLLMENT FORM</div>
                            <div style="font-size: 7.2pt; font-weight: 700; letter-spacing: 0.3px; margin-top: 2px;">
                                REGISTRY SYSTEM FOR BASIC SECTORS IN AGRICULTURE (RSBSA)
                            </div>
                        </td>
                    </tr>
                </table>

                <table style="margin-top: 7px;">
                    <tr>
                        <td style="width: 78%; vertical-align: bottom;">
                            <table>
                                <tr>
                                    <td style="width: 28%; font-size: 5.8pt; font-weight: 800; line-height: 1.15; vertical-align: middle;">
                                        ENROLLMENT TYPE &amp;<br>DATE ADMINISTERED:
                                    </td>
                                    <td style="width: 30%; font-size: 7.4pt; vertical-align: middle;">
                                        {!! $chk($enrollType !== 'updating') !!} New &nbsp;&nbsp;
                                        {!! $chk($enrollType === 'updating') !!} Updating
                                    </td>
                                    <td style="width: 42%; vertical-align: middle;">
                                        <div>
                                            @for ($i = 0; $i < 8; $i++)
                                                <span class="dbox-sm">{{ $adminDigits[$i] === ' ' ? "\u{00A0}" : $adminDigits[$i] }}</span>
                                            @endfor
                                        </div>
                                        <div style="font-size: 4.6pt; letter-spacing: 3.1px; padding-left: 2px;">M M D D Y Y Y Y</div>
                                    </td>
                                </tr>
                            </table>
                            <table style="margin-top: 4px;">
                                <tr>
                                    <td style="width: 26%; font-size: 6.4pt; font-weight: 800; font-style: italic; vertical-align: middle;">
                                        Reference Number:
                                    </td>
                                    <td style="vertical-align: middle;">
                                        <div>
                                            <span class="dbox-sm">{{ $refChars[0] === ' ' ? "\u{00A0}" : $refChars[0] }}</span><span class="dbox-sm">{{ $refChars[1] === ' ' ? "\u{00A0}" : $refChars[1] }}</span><span class="dash-s">-</span><span class="dbox-sm">{{ $refChars[2] === ' ' ? "\u{00A0}" : $refChars[2] }}</span><span class="dbox-sm">{{ $refChars[3] === ' ' ? "\u{00A0}" : $refChars[3] }}</span><span class="dash-s">-</span><span class="dbox-sm">{{ $refChars[4] === ' ' ? "\u{00A0}" : $refChars[4] }}</span><span class="dbox-sm">{{ $refChars[5] === ' ' ? "\u{00A0}" : $refChars[5] }}</span><span class="dash-s">-</span><span class="dbox-sm">{{ $refChars[6] === ' ' ? "\u{00A0}" : $refChars[6] }}</span><span class="dbox-sm">{{ $refChars[7] === ' ' ? "\u{00A0}" : $refChars[7] }}</span><span class="dbox-sm">{{ $refChars[8] === ' ' ? "\u{00A0}" : $refChars[8] }}</span><span class="dash-s">-</span><span class="dbox-sm">{{ $refChars[9] === ' ' ? "\u{00A0}" : $refChars[9] }}</span><span class="dbox-sm">{{ $refChars[10] === ' ' ? "\u{00A0}" : $refChars[10] }}</span><span class="dbox-sm">{{ $refChars[11] === ' ' ? "\u{00A0}" : $refChars[11] }}</span><span class="dbox-sm">{{ $refChars[12] === ' ' ? "\u{00A0}" : $refChars[12] }}</span><span class="dbox-sm">{{ $refChars[13] === ' ' ? "\u{00A0}" : $refChars[13] }}</span><span class="dbox-sm">{{ $refChars[14] === ' ' ? "\u{00A0}" : $refChars[14] }}</span>
                                        </div>
                                        <div style="font-size: 4.5pt; font-weight: 700; margin-top: 1px;">
                                            &nbsp;REGION &nbsp;&nbsp; PROVINCE &nbsp; CITY/MUNI &nbsp;&nbsp;&nbsp; BARANGAY
                                        </div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                        <td style="width: 22%; text-align: right; vertical-align: bottom;">
                            <img src="{{ $aniBadgeUri }}" alt="Ani at Kita" style="width: 82px; height: 34px;">
                        </td>
                    </tr>
                </table>
            </td>

            {{-- 2x2 PICTURE BOX --}}
            <td style="width: 24%; text-align: center; vertical-align: middle; padding: 6px;">
                @if ($photoPath)
                    <img src="{{ $photoPath }}" alt="2x2 Photo" style="width: 102px; height: 102px; object-fit: cover; border: 0.8px solid #000;">
                @else
                    <div style="font-size: 9.5pt; font-weight: 800; line-height: 1.15; margin-bottom: 18px;">
                        2x2<br>PICTURE
                    </div>
                    <div style="font-size: 7.2pt; font-weight: 400; line-height: 1.25;">
                        PHOTO TAKEN<br>WITHIN 6 MONTHS
                    </div>
                @endif
            </td>
        </tr>
    </table>

    {{-- PART I: PERSONAL INFORMATION --}}
    <div class="black-bar">PART I: PERSONAL INFORMATION</div>

    {{-- NAME & SEX --}}
    <table>
        <tr>
            <td style="width: 49%; padding: 6px 8px 3px 8px;">
                <div class="uline">{{ $upper($form['surname'] ?? $farmer->last_name ?? '') }}</div>
                <div class="sub">SURNAME</div>
            </td>
            <td style="width: 51%; padding: 6px 8px 3px 8px;">
                <div class="uline">{{ $upper($form['first_name'] ?? $farmer->first_name ?? '') }}</div>
                <div class="sub">FIRST NAME</div>
            </td>
        </tr>
    </table>
    <table class="b-bot">
        <tr>
            <td style="width: 48%; padding: 3px 8px 4px 8px; vertical-align: bottom;">
                <div class="uline">{{ $upper($form['middle_name'] ?? $farmer->middle_name ?? '') }}</div>
                <div class="sub">MIDDLE NAME</div>
            </td>
            <td style="width: 22%; padding: 3px 8px 4px 4px; vertical-align: bottom;">
                <div class="uline">{{ $upper($form['extension_name'] ?? $farmer->extension_name ?? '') }}</div>
                <div class="sub">EXTENSION NAME</div>
            </td>
            <td style="width: 30%; border-left: 0.9px solid #000; border-top: 0.9px solid #000; padding: 4px 8px; vertical-align: middle;">
                <span class="lbl">SEX:</span>
                &nbsp;&nbsp;{!! $chk($sex === 'male' || $sex === 'm') !!} <span style="font-size: 7.4pt;">Male</span>
                &nbsp;&nbsp;&nbsp;{!! $chk($sex === 'female' || $sex === 'f') !!} <span style="font-size: 7.4pt;">Female</span>
            </td>
        </tr>
    </table>

    {{-- ADDRESS --}}
    <div class="b-bot" style="padding: 5px 8px 5px 8px;">
        <table>
            <tr>
                <td style="width: 9%; font-size: 6.8pt; font-weight: 800; vertical-align: top; padding-top: 3px;">ADDRESS</td>
                <td style="width: 31%; padding-right: 6px;">
                    <div class="rect-box">{{ $upper($form['house_lot_purok'] ?? $farmer->house_lot_bldg_no_purok ?? '') }}</div>
                    <div class="sub">HOUSE/LOT/BLDG. NO./PUROK</div>
                </td>
                <td style="width: 31%; padding-right: 6px;">
                    <div class="rect-box">{{ $upper($form['street_sitio_subdivision'] ?? $farmer->street_sitio_subdv ?? '') }}</div>
                    <div class="sub">STREET/SITIO/SUBDV.</div>
                </td>
                <td style="width: 29%;">
                    <div class="rect-box">{{ $upper($form['barangay'] ?? $farmer->barangay ?? '') }}</div>
                    <div class="sub">BARANGAY</div>
                </td>
            </tr>
        </table>
        <table style="margin-top: 4px;">
            <tr>
                <td style="width: 38%; padding-right: 6px;">
                    <div class="rect-box">{{ $upper($form['municipality_city'] ?? $farmer->municipality_city ?? '') }}</div>
                    <div class="sub">MUNICIPALITY/CITY</div>
                </td>
                <td style="width: 34%; padding-right: 6px;">
                    <div class="rect-box">{{ $upper($form['province'] ?? $farmer->province ?? '') }}</div>
                    <div class="sub">PROVINCE</div>
                </td>
                <td style="width: 28%;">
                    <div class="rect-box">{{ $upper($form['region'] ?? $farmer->region ?? '') }}</div>
                    <div class="sub">REGION</div>
                </td>
            </tr>
        </table>
    </div>

    {{-- TWO-COLUMN PERSONAL DETAILS --}}
    <table class="b-bot">
        <tr>
            {{-- LEFT COLUMN (50%) --}}
            <td style="width: 50%; border-right: 0.9px solid #000; padding: 0; vertical-align: top;">
                {{-- Mobile & Landline --}}
                <div class="b-bot" style="padding: 4px 6px;">
                    <table>
                        <tr>
                            <td style="width: 50%; padding-right: 6px;">
                                <div class="lbl" style="font-size: 6pt; margin-bottom: 2px;">MOBILE NUMBER:</div>
                                <div class="rect-box" style="min-height: 15px;">{{ $mobileRaw }}</div>
                            </td>
                            <td style="width: 50%;">
                                <div class="lbl" style="font-size: 6pt; margin-bottom: 2px;">LANDLINE NUMBER:</div>
                                <div class="rect-box" style="min-height: 15px;">{{ $landlineRaw }}</div>
                            </td>
                        </tr>
                    </table>
                </div>

                {{-- DOB & Place of Birth --}}
                <table class="b-bot">
                    <tr>
                        <td style="width: 47%; border-right: 0.85px solid #000; padding: 4px 6px; vertical-align: top;">
                            <div class="lbl" style="font-size: 6pt; margin-bottom: 3px;">DATE OF BIRTH:</div>
                            <div>
                                @for ($i = 0; $i < 8; $i++)
                                    <span class="dbox">{{ $dobDigits[$i] === ' ' ? "\u{00A0}" : $dobDigits[$i] }}</span>
                                @endfor
                            </div>
                            <div style="font-size: 5pt; letter-spacing: 3.4px; margin-top: 2px; padding-left: 2px;">M M D D Y Y Y Y</div>
                        </td>
                        <td style="width: 53%; padding: 4px 6px; vertical-align: top;">
                            <div class="lbl" style="font-size: 6pt;">PLACE OF BIRTH:</div>
                            <div class="uline" style="min-height: 12px; font-size: 6.8pt;">{{ $upper($form['place_of_birth_city'] ?? $farmer->place_of_birth_municipality ?? '') }}</div>
                            <div class="sub" style="font-size: 4.5pt;">MUNICIPALITY</div>
                            <div class="uline" style="min-height: 12px; font-size: 6.8pt;">
                                {{ $upper(trim(($form['place_of_birth_province'] ?? $farmer->place_of_birth_province ?? '') . (!empty($farmer->place_of_birth_country) ? ', ' . $farmer->place_of_birth_country : ', PHILIPPINES'), ', ')) }}
                            </div>
                            <div class="sub" style="font-size: 4.5pt;">PROVINCE/STATE &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; COUNTRY</div>
                        </td>
                    </tr>
                </table>

                {{-- Religion, Civil Status, Spouse --}}
                <div class="b-bot" style="padding: 5px 6px;">
                    <div style="margin-bottom: 4px;">
                        <span class="lbl">RELIGION:</span>
                        &nbsp;{!! $chk(str_contains($rel, 'christ') || str_contains($rel, 'catholic')) !!} Christianity
                        &nbsp;{!! $chk(str_contains($rel, 'islam') || str_contains($rel, 'muslim')) !!} Islam
                        &nbsp;{!! $chk($rel !== '' && !str_contains($rel, 'christ') && !str_contains($rel, 'catholic') && !str_contains($rel, 'islam') && !str_contains($rel, 'muslim')) !!} Others, specify
                        <span style="display: inline-block; border-bottom: 0.7px solid #000; min-width: 48px; font-weight: 700;">{{ $upper($form['religion_other'] ?? '') }}</span>
                    </div>
                    <div style="margin-bottom: 5px;">
                        <span class="lbl">CIVIL STATUS:</span>
                        &nbsp;{!! $chk($civil === 'single') !!} Single
                        &nbsp;{!! $chk($civil === 'married') !!} Married
                        &nbsp;{!! $chk(str_contains($civil, 'widow')) !!} Widowed
                        &nbsp;{!! $chk(str_contains($civil, 'separat')) !!} Separated
                    </div>
                    <table>
                        <tr>
                            <td style="width: 34%; font-size: 6.2pt; font-weight: 800; line-height: 1.15; vertical-align: bottom;">
                                NAME OF SPOUSE<br>IF MARRIED:
                            </td>
                            <td style="vertical-align: bottom;">
                                <div class="uline">{{ $spouseFull }}</div>
                            </td>
                        </tr>
                    </table>
                </div>

                {{-- Mother's Maiden Name --}}
                <div class="b-bot" style="padding: 4px 6px;">
                    <table>
                        <tr>
                            <td style="width: 34%; font-size: 6.2pt; font-weight: 800; line-height: 1.15; vertical-align: middle;">
                                MOTHER'S<br>MAIDEN NAME:
                            </td>
                            <td style="vertical-align: middle;">
                                <div style="font-weight: 700; font-size: 7.4pt; text-transform: uppercase;">{{ $motherFull }}</div>
                            </td>
                        </tr>
                    </table>
                </div>

                {{-- Household Head --}}
                <div style="padding: 5px 6px; line-height: 1.45;">
                    <div>
                        <span class="lbl">HOUSEHOLD HEAD?</span>
                        &nbsp;&nbsp;&nbsp;{!! $chk($isHhHead) !!} Yes
                        &nbsp;&nbsp;&nbsp;{!! $chk(!$isHhHead) !!} No
                    </div>
                    <div>
                        If no, name of household head:
                        <span style="display: inline-block; border-bottom: 0.7px solid #000; min-width: 120px; font-weight: 700; padding: 0 3px;">{{ $isHhHead ? '' : $hhHeadName }}</span>
                    </div>
                    <div style="padding-left: 60px;">
                        Relationship:
                        <span style="display: inline-block; border-bottom: 0.7px solid #000; min-width: 115px; font-weight: 700; padding: 0 3px;">{{ $isHhHead ? '' : $upper($farmer->relationship_to_household_head ?? '') }}</span>
                    </div>
                    <div>
                        No. of living household members:
                        <span style="display: inline-block; border-bottom: 0.7px solid #000; min-width: 60px; text-align: center; font-weight: 700;">{{ $farmer->no_living_household_members ?? '' }}</span>
                    </div>
                    <div>
                        No. of male:
                        <span style="display: inline-block; border-bottom: 0.7px solid #000; min-width: 48px; text-align: center; font-weight: 700;">{{ $farmer->no_male_household_members ?? '' }}</span>
                        &nbsp;&nbsp;&nbsp;&nbsp;No. of female:
                        <span style="display: inline-block; border-bottom: 0.7px solid #000; min-width: 48px; text-align: center; font-weight: 700;">{{ $farmer->no_female_household_members ?? '' }}</span>
                    </div>
                </div>
            </td>

            {{-- RIGHT COLUMN (50%) --}}
            <td style="width: 50%; padding: 0; vertical-align: top;">
                {{-- Highest Formal Education --}}
                <div class="b-bot" style="padding: 4px 6px;">
                    <div class="lbl" style="margin-bottom: 3px;">HIGHEST FORMAL EDUCATION:</div>
                    <table style="font-size: 6.3pt;">
                        <tr>
                            <td style="width: 36%; padding-bottom: 2.5px;">{!! $chk(str_contains($edu, 'pre')) !!} Pre-school</td>
                            <td style="width: 39%; padding-bottom: 2.5px;">{!! $chk(str_contains($edu, 'junior')) !!} Junior High School (K-12)</td>
                            <td style="width: 25%; padding-bottom: 2.5px;">{!! $chk(str_contains($edu, 'voc')) !!} Vocational</td>
                        </tr>
                        <tr>
                            <td style="padding-bottom: 2.5px;">{!! $chk(str_contains($edu, 'elem')) !!} Elementary</td>
                            <td style="padding-bottom: 2.5px;">{!! $chk(str_contains($edu, 'senior')) !!} Senior High School (K-12)</td>
                            <td style="padding-bottom: 2.5px;">{!! $chk(str_contains($edu, 'post')) !!} Post-graduate</td>
                        </tr>
                        <tr>
                            <td>{!! $chk(str_contains($edu, 'non k-12') || $edu === 'high school') !!} High School (non K-12)</td>
                            <td>{!! $chk(str_contains($edu, 'college')) !!} College</td>
                            <td>{!! $chk($edu === 'none') !!} None</td>
                        </tr>
                    </table>
                </div>

                {{-- PWD --}}
                <div class="b-bot" style="padding: 5px 6px;">
                    <span class="lbl">PERSON WITH DISABILITY (PWD):</span>
                    &nbsp;&nbsp;&nbsp;{!! $chk($isPwd) !!} Yes
                    &nbsp;&nbsp;&nbsp;{!! $chk(!$isPwd) !!} No
                </div>

                {{-- 4Ps & Indigenous Group --}}
                <div class="b-bot" style="padding: 4px 6px; line-height: 1.45;">
                    <div>
                        <strong>4P's Beneficiary?</strong>
                        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
                        {!! $chk($is4ps) !!} Yes &nbsp;&nbsp;&nbsp;{!! $chk(!$is4ps) !!} No
                    </div>
                    <div>
                        Member of an <strong>Indigenous Group?</strong>
                        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
                        {!! $chk($isIp) !!} Yes &nbsp;&nbsp;&nbsp;{!! $chk(!$isIp) !!} No
                    </div>
                    <div>
                        If yes, specify:
                        <span style="display: inline-block; border-bottom: 0.7px solid #000; min-width: 175px; font-weight: 700; padding: 0 3px;">{{ $isIp ? $ipGroup : '' }}</span>
                    </div>
                </div>

                {{-- Government ID --}}
                <div class="b-bot" style="padding: 4px 6px; line-height: 1.4;">
                    <div>
                        <strong>With Government ID?</strong>
                        &nbsp;&nbsp;&nbsp;{!! $chk($hasGovId) !!} Yes
                        &nbsp;&nbsp;&nbsp;{!! $chk(!$hasGovId) !!} No
                    </div>
                    <div>
                        If yes, specify <strong>ID Type:</strong>
                        <span style="display: inline-block; border-bottom: 0.7px solid #000; min-width: 145px; font-weight: 700; padding: 0 3px;">{{ $govIdType }}</span>
                    </div>
                    <div style="padding-left: 34px;">
                        <strong>ID Number:</strong>
                        <span style="display: inline-block; border-bottom: 0.7px solid #000; min-width: 145px; font-weight: 700; padding: 0 3px;">{{ $govIdNum }}</span>
                    </div>
                </div>

                {{-- Farmers Association / Cooperative --}}
                <div class="b-bot" style="padding: 4px 6px; line-height: 1.45;">
                    <div>
                        Member of any <strong>Farmers Association/Cooperative?</strong>
                        &nbsp;&nbsp;{!! $chk($hasOrg) !!} Yes &nbsp;&nbsp;{!! $chk(!$hasOrg) !!} No
                    </div>
                    <div>
                        If yes, specify:
                        <span style="display: inline-block; border-bottom: 0.7px solid #000; min-width: 175px; font-weight: 700; padding: 0 3px;">{{ $orgJoined }}</span>
                    </div>
                </div>

                {{-- Emergency Contact --}}
                <div style="padding: 4px 6px;">
                    <table>
                        <tr>
                            <td style="width: 36%; font-size: 6pt; font-weight: 800; line-height: 1.15; vertical-align: bottom;">
                                PERSON TO NOTIFY IN<br>CASE OF EMERGENCY:
                            </td>
                            <td style="vertical-align: bottom;">
                                <div class="uline">{{ $emergName }}</div>
                            </td>
                        </tr>
                    </table>
                    <table style="margin-top: 5px;">
                        <tr>
                            <td style="width: 34%; font-size: 6.2pt; font-weight: 800; vertical-align: middle;">CONTACT NUMBER:</td>
                            <td style="vertical-align: middle;">
                                @for ($i = 0; $i < 11; $i++)
                                    <span class="dbox-sm">{{ $emergDigits[$i] === ' ' ? "\u{00A0}" : $emergDigits[$i] }}</span>
                                @endfor
                            </td>
                        </tr>
                    </table>
                </div>
            </td>
        </tr>
    </table>

    {{-- PART II: FARM PROFILE --}}
    <div class="black-bar">PART II: FARM PROFILE</div>

    {{-- MAIN LIVELIHOOD --}}
    <div class="b-bot" style="padding: 4px 8px;">
        <table>
            <tr>
                <td style="width: 18%; font-weight: 800; font-size: 6.8pt;">MAIN LIVELIHOOD</td>
                <td style="width: 17%; font-weight: 800; font-size: 6.8pt;">{!! $chk($liv === 'farmer') !!} FARMER</td>
                <td style="width: 26%; font-weight: 800; font-size: 6.8pt;">{!! $chk(str_contains($liv, 'worker')) !!} FARMWORKER/LABORER</td>
                <td style="width: 20%; font-weight: 800; font-size: 6.8pt;">{!! $chk(str_contains($liv, 'fisher')) !!} FISHERFOLK</td>
                <td style="width: 19%; font-weight: 800; font-size: 6.8pt;">{!! $chk(str_contains($liv, 'youth')) !!} AGRI YOUTH</td>
            </tr>
        </table>
    </div>

    {{-- 4-COLUMN LIVELIHOOD DETAILS --}}
    <table class="b-bot">
        <tr>
            {{-- Col 1: For farmers --}}
            <td style="width: 27%; border-right: 0.85px solid #000; padding: 4px 6px; vertical-align: top; line-height: 1.45;">
                <div style="text-align: center; font-weight: 800; font-style: italic; text-decoration: underline; margin-bottom: 3px;">For farmers:</div>
                <div style="font-weight: 800; margin-bottom: 2px;">Type of Farming Activity</div>
                <div>{!! $chk($hasRice) !!} Rice</div>
                <div>{!! $chk($hasCorn) !!} Corn</div>
                <div>{!! $chk($otherCrops !== '') !!} Other crops,<br><span style="padding-left: 14px;">please specify:</span> <span style="border-bottom: 0.7px solid #000; display: inline-block; min-width: 68px; font-weight: 700; font-size: 6pt;">{{ $upper($otherCrops) }}</span></div>
                <div>{!! $chk(str_contains($farmerAct, 'livestock')) !!} Livestock,<br><span style="padding-left: 14px;">please specify:</span> <span style="border-bottom: 0.7px solid #000; display: inline-block; min-width: 68px;"></span></div>
                <div>{!! $chk(str_contains($farmerAct, 'poultry')) !!} Poultry,<br><span style="padding-left: 14px;">please specify:</span> <span style="border-bottom: 0.7px solid #000; display: inline-block; min-width: 68px;"></span></div>
            </td>

            {{-- Col 2: For farmworkers --}}
            <td style="width: 22%; border-right: 0.85px solid #000; padding: 4px 6px; vertical-align: top; line-height: 1.45;">
                <div style="text-align: center; font-weight: 800; font-style: italic; text-decoration: underline; margin-bottom: 3px;">For farmworkers:</div>
                <div style="font-weight: 800; margin-bottom: 2px;">Kind of Work</div>
                <div>{!! $chk((bool) ($farmer->farmworker_land_preparation ?? false)) !!} Land Preparation</div>
                <div>{!! $chk((bool) ($farmer->farmworker_planting ?? false)) !!} Planting/Transplanting</div>
                <div>{!! $chk((bool) ($farmer->farmworker_cultivation ?? false)) !!} Cultivation</div>
                <div>{!! $chk((bool) ($farmer->farmworker_harvesting ?? false)) !!} Harvesting</div>
                <div>{!! $chk((bool) ($farmer->farmworker_others ?? false)) !!} Others, please specify:<br><span style="border-bottom: 0.7px solid #000; display: inline-block; width: 100%; min-height: 11px;">{{ $upper($farmer->farmworker_others_specify ?? '') }}</span></div>
            </td>

            {{-- Col 3: For fisherfolk --}}
            <td style="width: 27%; border-right: 0.85px solid #000; padding: 4px 6px; vertical-align: top; line-height: 1.32;">
                <div style="text-align: center; font-weight: 800; font-style: italic; text-decoration: underline; margin-bottom: 3px;">For fisherfolk:</div>
                <div style="font-size: 5.5pt; text-align: justify; margin-bottom: 4px;">
                    The Lending Conduit shall coordinate with the Bureau of Fisheries and Aquatic Resources (BFAR) in the issuance of a certification that the fisherfolk-borrower under PUNLA/PLEA is registered under the Municipal Registration (FishR).
                </div>
                <div style="font-weight: 800; margin-bottom: 2px;">Type of Fishing Activity</div>
                <table style="font-size: 6pt;">
                    <tr>
                        <td style="width: 50%; padding-bottom: 2px;">{!! $chkSm((bool) ($farmer->fisherfolk_fish_capture ?? false)) !!} Fish Capture</td>
                        <td style="width: 50%; padding-bottom: 2px;">{!! $chkSm((bool) ($farmer->fisherfolk_processing ?? false)) !!} Fish Processing</td>
                    </tr>
                    <tr>
                        <td style="padding-bottom: 2px;">{!! $chkSm((bool) ($farmer->fisherfolk_aquaculture ?? false)) !!} Aquaculture</td>
                        <td style="padding-bottom: 2px;">{!! $chkSm((bool) ($farmer->fisherfolk_vending ?? false)) !!} Fish Vending</td>
                    </tr>
                    <tr>
                        <td colspan="2" style="padding-bottom: 2px;">{!! $chkSm((bool) ($farmer->fisherfolk_gleaning ?? false)) !!} Gleaning</td>
                    </tr>
                    <tr>
                        <td colspan="2">{!! $chkSm((bool) ($farmer->fisherfolk_others ?? false)) !!} Others, please specify: <span style="border-bottom: 0.7px solid #000; display: inline-block; min-width: 52px;">{{ $upper($farmer->fisherfolk_others_specify ?? '') }}</span></td>
                    </tr>
                </table>
            </td>

            {{-- Col 4: For agri youth --}}
            <td style="width: 24%; padding: 4px 6px; vertical-align: top; line-height: 1.3;">
                <div style="text-align: center; font-weight: 800; font-style: italic; text-decoration: underline; margin-bottom: 3px;">For agri youth:</div>
                <div style="font-size: 5.3pt; text-align: justify; margin-bottom: 3px;">
                    For the purposes of trainings, financial assistance, and other programs catered to the youth with involvement to any agriculture activity.
                </div>
                <div style="font-weight: 800; margin-bottom: 2px;">Type of Involvement</div>
                <div style="font-size: 5.6pt; line-height: 1.25;">
                    <div>{!! $chkSm((bool) ($farmer->agri_youth_farming_household ?? false)) !!} part of a farming household</div>
                    <div>{!! $chkSm((bool) ($farmer->agri_youth_formal_course ?? false)) !!} attending/attended formal agri-fishery related course</div>
                    <div>{!! $chkSm(false) !!} attending/attended non-formal agri-fishery related course</div>
                    <div>{!! $chkSm((bool) ($farmer->agri_youth_participated ?? false)) !!} participated in any agricultural activity/program</div>
                    <div>{!! $chkSm((bool) ($farmer->agri_youth_others ?? false)) !!} others, specify <span style="border-bottom: 0.7px solid #000; display: inline-block; min-width: 45px;">{{ $upper($farmer->agri_youth_others_specify ?? '') }}</span></div>
                </div>
            </td>
        </tr>
    </table>

    {{-- GROSS ANNUAL INCOME --}}
    <div style="padding: 4px 8px;">
        <table>
            <tr>
                <td style="width: 28%; font-weight: 800;">Gross Annual Income Last Year:</td>
                <td style="width: 36%;">
                    Farming:
                    <span style="display: inline-block; border-bottom: 0.75px solid #000; min-width: 120px; font-weight: 700; padding: 0 4px;">
                        {{ !empty($farmer->gross_annual_income_farming) ? 'PHP ' . number_format((float) $farmer->gross_annual_income_farming, 2) : '' }}
                    </span>
                </td>
                <td style="width: 36%;">
                    Non-farming:
                    <span style="display: inline-block; border-bottom: 0.75px solid #000; min-width: 115px; font-weight: 700; padding: 0 4px;">
                        {{ !empty($farmer->gross_annual_income_non_farming) ? 'PHP ' . number_format((float) $farmer->gross_annual_income_non_farming, 2) : '' }}
                    </span>
                </td>
            </tr>
        </table>
    </div>
</div>

{{-- DASHED TEAR-OFF LINE --}}
<div class="cut-wrap">
    <div class="cut-line"></div>
</div>

{{-- ENROLLMENT CLIENT'S COPY --}}
<div class="outer-box" style="padding: 6px 8px 6px 8px;">
    <table>
        <tr>
            <td style="width: 24%; text-align: right; padding-right: 8px; vertical-align: middle;">
                @if (file_exists($logoPath))
                    <img src="{{ $logoPath }}" alt="DA Logo" style="width: 36px; height: 36px;">
                @endif
            </td>
            <td style="width: 76%; vertical-align: middle;">
                <div style="font-size: 11pt; font-weight: 800; line-height: 1.1;">Registry System for Basic Sectors in Agriculture (RSBSA)</div>
                <div style="font-size: 10pt; font-weight: 800; letter-spacing: 0.3px; padding-left: 72px;">ENROLLMENT CLIENT'S COPY</div>
            </td>
        </tr>
    </table>

    <table style="margin-top: 6px;">
        <tr>
            <td style="width: 17%; font-size: 6.6pt; font-weight: 800; font-style: italic; vertical-align: middle;">Reference Number:</td>
            <td style="vertical-align: middle;">
                <div>
                    <span class="dbox-sm">{{ $refChars[0] === ' ' ? "\u{00A0}" : $refChars[0] }}</span><span class="dbox-sm">{{ $refChars[1] === ' ' ? "\u{00A0}" : $refChars[1] }}</span><span class="dash-s">-</span><span class="dbox-sm">{{ $refChars[2] === ' ' ? "\u{00A0}" : $refChars[2] }}</span><span class="dbox-sm">{{ $refChars[3] === ' ' ? "\u{00A0}" : $refChars[3] }}</span><span class="dash-s">-</span><span class="dbox-sm">{{ $refChars[4] === ' ' ? "\u{00A0}" : $refChars[4] }}</span><span class="dbox-sm">{{ $refChars[5] === ' ' ? "\u{00A0}" : $refChars[5] }}</span><span class="dash-s">-</span><span class="dbox-sm">{{ $refChars[6] === ' ' ? "\u{00A0}" : $refChars[6] }}</span><span class="dbox-sm">{{ $refChars[7] === ' ' ? "\u{00A0}" : $refChars[7] }}</span><span class="dbox-sm">{{ $refChars[8] === ' ' ? "\u{00A0}" : $refChars[8] }}</span><span class="dash-s">-</span><span class="dbox-sm">{{ $refChars[9] === ' ' ? "\u{00A0}" : $refChars[9] }}</span><span class="dbox-sm">{{ $refChars[10] === ' ' ? "\u{00A0}" : $refChars[10] }}</span><span class="dbox-sm">{{ $refChars[11] === ' ' ? "\u{00A0}" : $refChars[11] }}</span><span class="dbox-sm">{{ $refChars[12] === ' ' ? "\u{00A0}" : $refChars[12] }}</span><span class="dbox-sm">{{ $refChars[13] === ' ' ? "\u{00A0}" : $refChars[13] }}</span><span class="dbox-sm">{{ $refChars[14] === ' ' ? "\u{00A0}" : $refChars[14] }}</span>
                </div>
                <div style="font-size: 4.5pt; font-weight: 700; margin-top: 1px;">
                    &nbsp;REGION &nbsp;&nbsp; PROVINCE &nbsp; CITY/MUNI &nbsp;&nbsp;&nbsp; BARANGAY
                </div>
            </td>
        </tr>
    </table>

    <table style="margin-top: 5px;">
        <tr>
            <td style="width: 49%; padding-right: 8px;">
                <div class="uline">{{ $upper($form['surname'] ?? $farmer->last_name ?? '') }}</div>
                <div class="sub">SURNAME</div>
            </td>
            <td style="width: 51%; padding-left: 8px;">
                <div class="uline">{{ $upper($form['first_name'] ?? $farmer->first_name ?? '') }}</div>
                <div class="sub">FIRST NAME</div>
            </td>
        </tr>
    </table>

    <table style="margin-top: 4px;">
        <tr>
            <td style="width: 49%; padding-right: 8px; vertical-align: bottom;">
                <div class="uline">{{ $upper($form['middle_name'] ?? $farmer->middle_name ?? '') }}</div>
                <div class="sub">MIDDLE NAME</div>
            </td>
            <td style="width: 24%; padding: 0 8px; vertical-align: bottom;">
                <div class="uline">{{ $upper($form['extension_name'] ?? $farmer->extension_name ?? '') }}</div>
                <div class="sub">EXTENSION NAME</div>
            </td>
            <td style="width: 27%; text-align: right; vertical-align: bottom;">
                <img src="{{ $aniBadgeUri }}" alt="Ani at Kita" style="width: 66px; height: 27px;">
            </td>
        </tr>
    </table>
</div>
<div class="not-for-sale">THIS FORM IS NOT FOR SALE</div>

{{-- ════════════════════════════════════════════════════════════════════════
     PAGE 2: FARM PARCELS, OWNERSHIP LEGEND, DECLARATION & VERIFICATION
════════════════════════════════════════════════════════════════════════ --}}
<div class="page-break"></div>

<div class="outer-box">
    {{-- TOP PARCEL COUNT & ROTATION HEADER --}}
    <div class="b-bot" style="padding: 6px 8px; font-size: 7pt;">
        <strong>No. of Farm Parcels:</strong>
        <span style="display: inline-block; border-bottom: 0.75px solid #000; min-width: 36px; text-align: center; font-weight: 700;">{{ $actualParcelCount ?: '' }}</span>
        &nbsp;&nbsp;&nbsp;&nbsp;<strong>Name of Farmer/s in Rotation:</strong>
        (P1) <span style="display: inline-block; border-bottom: 0.75px solid #000; min-width: 85px; font-weight: 700;">{{ $upper($parcels[0]['rotational_tiller_name'] ?? '') }}</span>
        (P2) <span style="display: inline-block; border-bottom: 0.75px solid #000; min-width: 85px; font-weight: 700;">{{ $upper($parcels[1]['rotational_tiller_name'] ?? '') }}</span>
        (P3) <span style="display: inline-block; border-bottom: 0.75px solid #000; min-width: 85px; font-weight: 700;">{{ $upper($parcels[2]['rotational_tiller_name'] ?? '') }}</span>
    </div>

    {{-- FARM PARCELS TABLE --}}
    <table class="p-tbl">
        <thead>
            <tr>
                <th style="width: 5%;">FARM<br>PARCEL<br>NO.</th>
                <th style="width: 39%;">FARM LAND DESCRIPTION</th>
                <th style="width: 14%;">CROP/COMMODITY<br><span style="font-weight: 400; font-style: italic; font-size: 5.2pt;">(Rice/Corn/HVC/<br>Livestock/Poultry/<br>Agri-fishery)</span><br><span style="font-size: 5.2pt;">For Livestock &amp; Poultry<br>(specify type of animal)</span></th>
                <th style="width: 7%;">SIZE (ha)</th>
                <th style="width: 8%;">NO. OF<br>HEAD<br><span style="font-weight: 400; font-style: italic; font-size: 5pt;">(For Livestock<br>and Poultry)</span></th>
                <th style="width: 8%;">FARM TYPE<br>**</th>
                <th style="width: 8%;">ORGANIC<br>PRACTITIONER<br>(Y/N)</th>
                <th style="width: 11%;">REMARKS</th>
            </tr>
        </thead>
        <tbody>
            @for ($pIdx = 0; $pIdx < 3; $pIdx++)
                @php
                    $p = $parcels[$pIdx] ?? [];
                    $ad = strtolower(trim((string) ($p['within_ancestral_domain'] ?? '')));
                    $arb = strtolower(trim((string) ($p['is_arb'] ?? '')));
                    $own = strtolower(trim((string) ($p['ownership_type'] ?? '')));
                    $ownerName = $upper($p['land_owner_name'] ?? '');
                @endphp
                <tr>
                    <td rowspan="5" style="text-align: center; vertical-align: middle; font-size: 8.5pt; font-weight: 700;">
                        {{ $pIdx + 1 }}
                    </td>
                    <td rowspan="5" style="padding: 4px 5px; font-size: 6pt; line-height: 1.3;">
                        <div>
                            <strong>Farm Location:</strong>
                            <span style="display: inline-block; border-bottom: 0.7px solid #000; width: 72%; font-weight: 700; padding: 0 3px;">{{ $upper($p['barangay'] ?? '') }}</span>
                            <div style="font-size: 4.5pt; text-align: center; padding-left: 40px;">BARANGAY</div>
                        </div>
                        <div style="margin-top: 1px;">
                            <span style="display: inline-block; border-bottom: 0.7px solid #000; width: 100%; font-weight: 700; padding: 0 3px;">{{ $upper($p['municipality_province'] ?? '') }}</span>
                            <div style="font-size: 4.5pt; text-align: center;">CITY/MUNICIPALITY</div>
                        </div>
                        <table style="margin-top: 3px;">
                            <tr>
                                <td style="width: 54%; border: none; padding: 0; vertical-align: top;">
                                    <div><strong>Total Farm Area (in hectares):</strong> <span style="border-bottom: 0.7px solid #000; display: inline-block; min-width: 24px; text-align: center; font-weight: 700;">{{ $p['total_area_ha'] ?? '' }}</span> ha</div>
                                    <div style="margin-top: 4px;"><strong>Ownership Document No*:</strong> <span style="border-bottom: 0.7px solid #000; display: inline-block; min-width: 34px; text-align: center; font-weight: 700;">{{ $upper($p['ownership_doc_code'] ?? '') }}</span></div>
                                </td>
                                <td style="width: 46%; border: none; padding: 0 0 0 4px; vertical-align: top;">
                                    <div><strong>Within Ancestral Domain:</strong><br>{!! $chkSm($ad === 'yes') !!} Yes &nbsp;&nbsp;{!! $chkSm($ad === 'no') !!} No</div>
                                    <div style="margin-top: 2px;"><strong>Agrarian Reform Beneficiary:</strong><br>{!! $chkSm($arb === 'yes') !!} Yes &nbsp;&nbsp;{!! $chkSm($arb === 'no') !!} No</div>
                                </td>
                            </tr>
                        </table>
                        <div style="margin-top: 3px;">
                            <strong>Ownership Type:</strong><br>
                            {!! $chkSm(str_contains($own, 'owner')) !!} Registered Owner &nbsp;&nbsp;&nbsp;
                            {!! $chkSm($own !== '' && !str_contains($own, 'owner') && !str_contains($own, 'tenant') && !str_contains($own, 'lessee')) !!} Others: <span style="border-bottom: 0.7px solid #000; display: inline-block; min-width: 46px;"></span><br>
                            {!! $chkSm(str_contains($own, 'tenant')) !!} Tenant (Name of Land Owner: <span style="border-bottom: 0.7px solid #000; display: inline-block; min-width: 78px; font-weight: 700;">{{ str_contains($own, 'tenant') ? $ownerName : '' }}</span>)<br>
                            {!! $chkSm(str_contains($own, 'lessee')) !!} Lessee (Name of Land Owner: <span style="border-bottom: 0.7px solid #000; display: inline-block; min-width: 78px; font-weight: 700;">{{ str_contains($own, 'lessee') ? $ownerName : '' }}</span>)
                        </div>
                    </td>
                    {{-- Commodity Row 1 --}}
                    <td style="height: 22px; text-align: center; vertical-align: middle; font-weight: 700;">{{ $upper($p['commodity'] ?? '') }}</td>
                    <td style="text-align: center; vertical-align: middle; font-weight: 700;">{{ $p['size_ha'] ?? '' }}</td>
                    <td style="text-align: center; vertical-align: middle; font-weight: 700;">{{ $p['no_of_heads_trees'] ?? '' }}</td>
                    <td style="text-align: center; vertical-align: middle; font-weight: 700;">{{ $mapFarmType($p['farm_type'] ?? '') }}</td>
                    <td style="text-align: center; vertical-align: middle; font-weight: 700;">{{ $upper($p['organic_agri'] ?? '') }}</td>
                    <td style="text-align: center; vertical-align: middle; font-size: 5.5pt; font-weight: 700;">{{ $upper($p['remarks'] ?? '') }}</td>
                </tr>
                @for ($r = 0; $r < 4; $r++)
                    <tr>
                        <td style="height: 21px;">&nbsp;</td>
                        <td>&nbsp;</td>
                        <td>&nbsp;</td>
                        <td>&nbsp;</td>
                        <td>&nbsp;</td>
                        <td>&nbsp;</td>
                    </tr>
                @endfor
            @endfor
        </tbody>
    </table>

    {{-- OWNERSHIP DOCUMENT & FARM TYPE LEGEND --}}
    <table class="b-bot" style="font-size: 6.2pt; line-height: 1.32;">
        <tr>
            <td style="width: 68%; border-right: 0.85px solid #000; padding: 5px 8px; vertical-align: top;">
                <div style="font-size: 8.5pt; font-weight: 800; margin-bottom: 3px;">OWNERSHIP DOCUMENT *</div>
                <table>
                    <tr>
                        <td style="width: 48%; border: none; padding: 0; vertical-align: top;">
                            1. &nbsp;Certificate of Land Transfer<br>
                            2. &nbsp;Emancipation Patent<br>
                            3. &nbsp;Individual Certificate of Land<br>
                            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Ownership Award (CLOA)<br>
                            4. &nbsp;Collective CLOA<br>
                            5. &nbsp;Co-ownership CLOA
                        </td>
                        <td style="width: 52%; border: none; padding: 0; vertical-align: top;">
                            6. &nbsp;&nbsp;Agricultural sales patent<br>
                            7. &nbsp;&nbsp;Homestead patent<br>
                            8. &nbsp;&nbsp;Free Patent<br>
                            9. &nbsp;&nbsp;Certificate of Title or Regular Title<br>
                            10. Certificate of Ancestral Domain Title<br>
                            11. Certificate of Ancestral Land Title<br>
                            12. Tax Declaration<br>
                            13. Others (e.g. Barangay Certification)
                        </td>
                    </tr>
                </table>
            </td>
            <td style="width: 32%; padding: 5px 10px; vertical-align: top;">
                <div style="font-size: 8.5pt; font-weight: 800; text-align: center; margin-bottom: 4px;">FARM TYPE **</div>
                <div>1 - Irrigated</div>
                <div>2 - Rainfed Upland</div>
                <div>3 - Rainfed Lowland</div>
                <div style="margin-top: 16px; font-style: italic;">(NOTE: not applicable to agri-fishery)</div>
            </td>
        </tr>
    </table>

    {{-- DECLARATION --}}
    <div class="b-bot" style="padding: 6px 10px; font-size: 6.8pt; line-height: 1.35;">
        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;I hereby declare that all information indicated above are true and correct, and that they may be used by Department of Agriculture for the purposes of registration to the Registry System for Basic Sectors in Agriculture (RSBSA) and other legitimate interests of the Department pursuant to its mandates.
    </div>

    {{-- APPLICANT SIGNATURE / THUMBMARK --}}
    <table>
        <tr>
            <td style="width: 21%; height: 42px; border-right: 0.85px solid #000; text-align: center; vertical-align: bottom; padding-bottom: 4px; font-weight: 700; font-size: 7.5pt;">
                {{ $dateSignedFormatted }}
            </td>
            <td style="width: 30%; border-right: 0.85px solid #000; text-align: center; vertical-align: bottom; padding-bottom: 4px; font-weight: 700; font-size: 7.5pt;">
                {{ $fullNameUpper }}
            </td>
            <td style="width: 27%; border-right: 0.85px solid #000;">&nbsp;</td>
            <td style="width: 22%;">&nbsp;</td>
        </tr>
        <tr style="background: #1a1a1a; color: #ffffff; font-weight: 800; font-size: 6.5pt; text-align: center;">
            <td style="border-right: 0.85px solid #fff; padding: 2.5px;">DATE</td>
            <td style="border-right: 0.85px solid #fff; padding: 2.5px;">PRINTED NAME OF APPLICANT</td>
            <td style="border-right: 0.85px solid #fff; padding: 2.5px;">SIGNATURE OF APPLICANT</td>
            <td style="padding: 2.5px;">THUMBMARK</td>
        </tr>
    </table>

    {{-- VERIFIED TRUE AND CORRECT BY --}}
    <div style="padding: 5px 8px 6px 8px;">
        <div style="font-size: 7pt; font-weight: 800; margin-bottom: 4px;">VERIFIED TRUE AND CORRECT BY:</div>
        <table>
            <tr>
                <td class="sig-cell" style="width: 36%;">
                    <div class="sig-line">{{ $upper($form['barangay_chairperson'] ?? $form['signatory_brgy'] ?? '') }}</div>
                    <div style="font-size: 5pt; margin-top: 1.5px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                    <div style="font-size: 5.2pt; font-weight: 800; line-height: 1.15;">
                        BARANGAY CHAIRMAN/ CITY / MUN. VETERINARIAN (LIVESTOCK) /<br>
                        MILL DISTRICT OFFICER (SUGARCANE) / IP LEADER / C/M/PARO (ARB)
                    </div>
                </td>
                <td class="sig-cell" style="width: 34%;">
                    <div class="sig-line">{{ $upper($form['city_municipal_agriculturist'] ?? $form['signatory_agriculturist'] ?? '') }}</div>
                    <div style="font-size: 5pt; margin-top: 1.5px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                    <div style="font-size: 6.5pt; font-weight: 800; line-height: 1.15;">
                        CITY/MUNICIPAL AGRICULTURE OFFICE
                    </div>
                </td>
                <td class="sig-cell" style="width: 30%;">
                    <div class="sig-line">{{ $upper($form['cafc_mafc_chairperson'] ?? $form['signatory_mafc'] ?? '') }}</div>
                    <div style="font-size: 5pt; margin-top: 1.5px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                    <div style="font-size: 6.5pt; font-weight: 800; line-height: 1.15;">
                        CAFC/MAFC CHAIRMAN
                    </div>
                </td>
            </tr>
        </table>
    </div>

    {{-- DATA PRIVACY POLICY --}}
    <div class="black-bar" style="text-align: center;">DATA PRIVACY POLICY</div>
    <div style="padding: 6px 10px; font-size: 6.5pt; line-height: 1.32;">
        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;The collection of personal information is for documentation, planning, reporting and processing purposes in availing agricultural related interventions. Processed data shall only be shared to partner agencies for planning, reporting and other use in accordance to the mandate of the agency. This is in compliance with the Data Sharing Policy of the department.<br>
        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;You have the right to ask for a copy of your personal data that we hold about you as well as to ask for it to be corrected if you think it is wrong. To do so, please contact &lt;Contact Person and Contact Details&gt;.
    </div>
</div>

<div class="not-for-sale" style="margin: 5px 0 8px 0;">THIS FORM IS NOT FOR SALE</div>

{{-- BOTTOM VERIFICATION COPY BOX --}}
<div class="outer-box" style="padding: 8px 8px 10px 8px;">
    <div style="font-size: 7pt; font-weight: 800; margin-bottom: 18px;">VERIFIED TRUE AND CORRECT BY:</div>
    <table>
        <tr>
            <td class="sig-cell" style="width: 36%;">
                <div class="sig-line" style="height: 22px; padding-top: 8px;"></div>
                <div style="font-size: 5pt; margin-top: 1.5px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                <div style="font-size: 5.5pt; font-weight: 800; line-height: 1.18;">
                    BARANGAY CHAIRMAN/ CITY / MUN. VETERINARIAN<br>
                    (LIVESTOCK) / MILL DISTRICT OFFICER (SUGARCANE) /<br>
                    IP LEADER / C/M/PARO (ARB)
                </div>
            </td>
            <td class="sig-cell" style="width: 34%;">
                <div class="sig-line" style="height: 22px; padding-top: 8px;"></div>
                <div style="font-size: 5pt; margin-top: 1.5px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                <div style="font-size: 7pt; font-weight: 800; line-height: 1.15;">
                    CITY/MUNICIPAL AGRICULTURE OFFICE
                </div>
            </td>
            <td class="sig-cell" style="width: 30%;">
                <div class="sig-line" style="height: 22px; padding-top: 8px;"></div>
                <div style="font-size: 5pt; margin-top: 1.5px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                <div style="font-size: 7pt; font-weight: 800; line-height: 1.15;">
                    CAFC/MAFC CHAIRMAN
                </div>
            </td>
        </tr>
    </table>
</div>

</body>
</html>
