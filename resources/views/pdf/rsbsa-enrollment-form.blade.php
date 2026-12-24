@php
    $upper = static fn ($v) => strtoupper(trim((string) ($v ?? '')));
    $chk = static fn (bool $cond) => $cond
        ? '<span class="cb">X</span>'
        : '<span class="cb">&nbsp;</span>';

    $sex = strtolower(trim((string) ($form['sex'] ?? $farmer->sex ?? '')));
    $civil = strtolower(trim((string) ($form['civil_status'] ?? $farmer->civil_status ?? '')));
    $edu = strtolower(trim((string) ($form['highest_formal_education'] ?? $farmer->highest_formal_education ?? '')));
    $rel = strtolower(trim((string) ($form['religion'] ?? $farmer->religion ?? '')));
    $liv = strtolower(trim((string) ($form['main_livelihood'] ?? $farmer->main_livelihood_type ?? 'farmer')));
    $enrollType = strtolower(trim((string) ($farmer->enrollment_type ?? 'new')));

    $adminDate = trim((string) ($form['date_signed'] ?? now()->format('Y-m-d')));
    $adminDigits = $adminDate ? date('mdY', strtotime($adminDate)) : str_repeat(' ', 8);

    $dobRaw = trim((string) ($form['date_of_birth'] ?? $farmer->birthdate ?? ''));
    $dobDigits = $dobRaw ? date('mdY', strtotime($dobRaw)) : str_repeat(' ', 8);

    $mobileDigits = preg_replace('/\D+/', '', (string) ($form['mobile_number'] ?? $farmer->contact_number ?? ''));
    if (strlen($mobileDigits) === 10 && str_starts_with($mobileDigits, '9')) {
        $mobileDigits = '0' . $mobileDigits;
    }
    $mobileDigits = str_pad(substr($mobileDigits, 0, 11), 11, ' ');

    $landlineDigits = preg_replace('/\D+/', '', (string) ($farmer->landline_number ?? ''));
    $landlineDigits = str_pad(substr($landlineDigits, 0, 10), 10, ' ');

    $emergDigits = preg_replace('/\D+/', '', (string) ($farmer->emergency_contact_number ?? ''));
    $emergDigits = str_pad(substr($emergDigits, 0, 11), 11, ' ');

    $refRaw = preg_replace('/[^A-Za-z0-9]/', '', strtoupper((string) ($form['rsbsa_number'] ?? $farmer->rsbsa_number ?? $farmer->lfid ?? '')));
    $refChars = str_pad(substr($refRaw, 0, 15), 15, ' ');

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
    $orgJoined = $upper(implode(', ', array_filter([
        $form['org_1'] ?? '',
        $form['org_2'] ?? '',
        $form['org_3'] ?? '',
    ])));
    $hasOrg = $orgJoined !== '';
    $hasGovId = !empty(trim((string) ($form['valid_id_type'] ?? $farmer->government_id_type ?? '')))
        || !empty(trim((string) ($form['valid_id_number'] ?? $farmer->government_id_number ?? '')));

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
        if ($v === '' || $v === '1' || str_contains($v, 'irrigat')) return '1';
        if ($v === '2' || str_contains($v, 'upland')) return '2';
        if ($v === '3' || str_contains($v, 'lowland')) return '3';
        return strtoupper((string) $raw);
    };

    $fullNameUpper = $upper(trim(($form['first_name'] ?? '') . ' ' . ($form['middle_name'] ?? '') . ' ' . ($form['surname'] ?? '') . ' ' . ($form['extension_name'] ?? '')));
    $farmerAct = strtolower((string) ($farmer->farmer_farming_activity ?? ''));
    $farmerComms = strtolower((string) ($farmer->farmer_commodities ?? ''));
@endphp
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>ANI AT KITA RSBSA Enrollment Form - {{ $fullNameUpper }}</title>
    <style>
        @page {
            size: 8.5in 13in;
            margin: 0.2in 0.26in 0.18in 0.26in;
        }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            padding: 0;
            font-family: Arial, Helvetica, sans-serif;
            font-size: 6.8pt;
            color: #000000;
            background: #ffffff;
            line-height: 1.2;
        }
        table { border-collapse: collapse; width: 100%; }
        .page-break { page-break-before: always; }

        .rev-tag {
            text-align: right;
            font-size: 5.8pt;
            font-weight: 700;
            margin-bottom: 2px;
        }
        .outer-box { border: 1.2px solid #000; }
        .black-bar {
            background: #000000;
            color: #ffffff;
            font-weight: 800;
            font-size: 7.5pt;
            padding: 2.5px 6px;
            text-transform: uppercase;
            letter-spacing: 0.2px;
        }
        .cell {
            border: 0.8px solid #000;
            padding: 3.5px 5px;
            vertical-align: top;
        }
        .lbl { font-size: 6pt; font-weight: 800; text-transform: uppercase; }
        .sub { font-size: 5pt; text-transform: uppercase; text-align: center; }
        .uline {
            border-bottom: 0.7px solid #000;
            min-height: 13px;
            font-size: 7.4pt;
            font-weight: 700;
            padding: 1px 3px 0 3px;
            text-transform: uppercase;
        }
        .addr-rect {
            border: 0.8px solid #000;
            min-height: 17px;
            font-size: 7.2pt;
            font-weight: 700;
            padding: 2px 4px;
            text-transform: uppercase;
        }
        .cb {
            display: inline-block;
            width: 9.5px;
            height: 9.5px;
            border: 0.8px solid #000;
            text-align: center;
            line-height: 9px;
            font-size: 7.2pt;
            font-weight: 800;
            vertical-align: middle;
            margin-right: 2px;
            background: #fff;
            color: #000;
        }
        .dbox {
            display: inline-block;
            width: 13px;
            height: 13px;
            border: 0.7px solid #000;
            text-align: center;
            line-height: 12.5px;
            font-size: 7pt;
            font-weight: 700;
            vertical-align: middle;
            margin-right: -0.7px;
            background: #fff;
        }
        .dbox-sm {
            display: inline-block;
            width: 11px;
            height: 12px;
            border: 0.7px solid #000;
            text-align: center;
            line-height: 11.5px;
            font-size: 6.5pt;
            font-weight: 700;
            vertical-align: middle;
            margin-right: -0.7px;
            background: #fff;
        }
        .cut-line {
            border-top: 1px dashed #000;
            margin: 6px 0;
            position: relative;
        }
        .not-for-sale {
            text-align: center;
            font-size: 7.2pt;
            font-weight: 800;
            letter-spacing: 0.4px;
            margin-top: 3px;
        }
        .p-hdr th {
            border: 0.8px solid #000;
            background: #ffffff;
            font-size: 6pt;
            font-weight: 800;
            text-align: center;
            padding: 3.5px 2px;
        }
        .sig-line {
            border-bottom: 0.8px solid #000;
            height: 24px;
            text-align: center;
            font-size: 7pt;
            font-weight: 700;
            vertical-align: bottom;
            padding-bottom: 1px;
        }
    </style>
</head>
<body>

{{-- ════════════════════════════════════════════════════════════════════════
     PAGE 1: ANI AT KITA RSBSA ENROLLMENT FORM (REVISED VERSION: 03-2021)
════════════════════════════════════════════════════════════════════════ --}}
<div class="rev-tag">REVISED VERSION: 03-2021</div>

<div class="outer-box">
    {{-- Header --}}
    <table>
        <tr>
            <td style="width: 76%; padding: 5px 7px; border-right: 0.8px solid #000; vertical-align: top;">
                <table>
                    <tr>
                        <td style="width: 58px; vertical-align: middle;">
                            @if (file_exists($logoPath))
                                <img src="{{ $logoPath }}" alt="DA Logo" style="width: 52px; height: 52px;">
                            @endif
                        </td>
                        <td style="vertical-align: middle; padding-left: 5px;">
                            <div style="font-size: 13pt; font-weight: 900; letter-spacing: 0.4px; line-height: 1;">ANI AT KITA</div>
                            <div style="font-size: 15.5pt; font-weight: 900; letter-spacing: 0.3px; line-height: 1.05;">RSBSA ENROLLMENT FORM</div>
                            <div style="font-size: 6.4pt; font-weight: 700; color: #333; margin-top: 2px;">REGISTRY SYSTEM FOR BASIC SECTORS IN AGRICULTURE (RSBSA)</div>
                        </td>
                    </tr>
                </table>

                <table style="margin-top: 7px;">
                    <tr>
                        <td style="width: 24%; font-size: 5.6pt; font-weight: 800; line-height: 1.15;">ENROLLMENT TYPE &amp;<br>DATE ADMINISTERED:</td>
                        <td style="width: 30%; font-size: 7pt;">
                            {!! $chk($enrollType !== 'updating') !!} New &nbsp;&nbsp;
                            {!! $chk($enrollType === 'updating') !!} Updating
                        </td>
                        <td style="width: 46%;">
                            @for ($i = 0; $i < 8; $i++)
                                <span class="dbox-sm">{!! $adminDigits[$i] === ' ' ? '&nbsp;' : e($adminDigits[$i]) !!}</span>
                            @endfor
                            <div style="font-size: 4.5pt; letter-spacing: 3px; margin-top: 1px;">&nbsp;M M D D Y Y Y Y</div>
                        </td>
                    </tr>
                    <tr>
                        <td style="font-size: 6.2pt; font-weight: 700; font-style: italic; padding-top: 4px;">Reference Number:</td>
                        <td colspan="2" style="padding-top: 4px;">
                            @for ($i = 0; $i < 15; $i++)
                                <span class="dbox-sm">{!! $refChars[$i] === ' ' ? '&nbsp;' : e($refChars[$i]) !!}</span>@if (in_array($i, [1, 3, 5, 8], true))<span style="padding: 0 1px;">-</span>@endif
                            @endfor
                            <div style="font-size: 4.4pt; margin-top: 1px;">
                                REGION &nbsp;&nbsp;&nbsp; PROVINCE &nbsp;&nbsp;&nbsp; CITY/MUNI &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; BARANGAY
                            </div>
                        </td>
                    </tr>
                </table>
            </td>
            <td style="width: 24%; text-align: center; vertical-align: middle; padding: 6px;">
                @if ($photoPath)
                    <img src="{{ $photoPath }}" alt="2x2 Photo" style="width: 112px; height: 112px; object-fit: cover; border: 0.8px solid #000;">
                @else
                    <div style="font-size: 9pt; font-weight: 900; margin-bottom: 18px;">2x2<br>PICTURE</div>
                    <div style="font-size: 6.8pt; font-weight: 600;">PHOTO TAKEN<br>WITHIN 6 MONTHS</div>
                @endif
            </td>
        </tr>
    </table>

    {{-- PART I: PERSONAL INFORMATION --}}
    <div class="black-bar">PART I: PERSONAL INFORMATION</div>

    {{-- Surname / First Name / Middle Name / Extension / Sex --}}
    <table>
        <tr>
            <td style="width: 50%; padding: 5px 8px 2px 8px;">
                <div class="uline">{{ $upper($form['surname'] ?? '') }}</div>
                <div class="sub" style="font-weight: 800; margin-top: 1px;">SURNAME</div>
            </td>
            <td style="width: 50%; padding: 5px 8px 2px 8px;">
                <div class="uline">{{ $upper($form['first_name'] ?? '') }}</div>
                <div class="sub" style="font-weight: 800; margin-top: 1px;">FIRST NAME</div>
            </td>
        </tr>
    </table>
    <table style="border-bottom: 0.8px solid #000;">
        <tr>
            <td style="width: 48%; padding: 2px 8px 4px 8px;">
                <div class="uline">{{ !empty($form['no_middle_name']) ? '' : $upper($form['middle_name'] ?? '') }}</div>
                <div class="sub" style="font-weight: 800; margin-top: 1px;">MIDDLE NAME</div>
            </td>
            <td style="width: 20%; padding: 2px 6px 4px 6px;">
                <div class="uline">{{ !empty($form['no_extension_name']) ? '' : $upper($form['extension_name'] ?? '') }}</div>
                <div class="sub" style="font-weight: 800; margin-top: 1px;">EXTENSION NAME</div>
            </td>
            <td style="width: 32%; border-left: 0.8px solid #000; border-top: 0.8px solid #000; padding: 4px 6px; vertical-align: middle; font-size: 7pt;">
                <strong>SEX:</strong> &nbsp;&nbsp;
                {!! $chk($sex === 'male' || $sex === 'm') !!} Male &nbsp;&nbsp;
                {!! $chk($sex === 'female' || $sex === 'f') !!} Female
            </td>
        </tr>
    </table>

    {{-- ADDRESS --}}
    <table style="border-bottom: 0.8px solid #000;">
        <tr>
            <td style="padding: 4px 7px;">
                <table>
                    <tr>
                        <td style="width: 10%; font-size: 6.5pt; font-weight: 800; vertical-align: top; padding-top: 4px;">ADDRESS</td>
                        <td style="width: 30%; padding-right: 5px;">
                            <div class="addr-rect">{{ $upper($form['house_lot_purok'] ?? '') }}</div>
                            <div class="sub" style="margin-top: 1px;">HOUSE/LOT/BLDG. NO./PUROK</div>
                        </td>
                        <td style="width: 30%; padding-right: 5px;">
                            <div class="addr-rect">{{ $upper($form['street_sitio_subdivision'] ?? '') }}</div>
                            <div class="sub" style="margin-top: 1px;">STREET/SITIO/SUBDV.</div>
                        </td>
                        <td style="width: 30%;">
                            <div class="addr-rect">{{ $upper($form['barangay'] ?? '') }}</div>
                            <div class="sub" style="margin-top: 1px;">BARANGAY</div>
                        </td>
                    </tr>
                    <tr>
                        <td></td>
                        <td style="padding-right: 5px; padding-top: 4px;">
                            <div class="addr-rect">{{ $upper($form['municipality_city'] ?? '') }}</div>
                            <div class="sub" style="margin-top: 1px;">MUNICIPALITY/CITY</div>
                        </td>
                        <td style="padding-right: 5px; padding-top: 4px;">
                            <div class="addr-rect">{{ $upper($form['province'] ?? '') }}</div>
                            <div class="sub" style="margin-top: 1px;">PROVINCE</div>
                        </td>
                        <td style="padding-top: 4px;">
                            <div class="addr-rect">{{ $upper($form['region'] ?? '') }}</div>
                            <div class="sub" style="margin-top: 1px;">REGION</div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    {{-- Two-Column Personal Info Details --}}
    <table>
        <tr>
            {{-- LEFT 50% --}}
            <td style="width: 50%; border-right: 0.8px solid #000; padding: 0; vertical-align: top;">
                {{-- Mobile & Landline --}}
                <div style="padding: 4px 5px; border-bottom: 0.8px solid #000;">
                    <table>
                        <tr>
                            <td style="width: 53%; padding-right: 4px;">
                                <div class="lbl" style="font-size: 5.6pt; margin-bottom: 2px;">MOBILE NUMBER:</div>
                                @for ($i = 0; $i < 11; $i++)
                                    <span class="dbox-sm">{!! $mobileDigits[$i] === ' ' ? '&nbsp;' : e($mobileDigits[$i]) !!}</span>
                                @endfor
                            </td>
                            <td style="width: 47%;">
                                <div class="lbl" style="font-size: 5.6pt; margin-bottom: 2px;">LANDLINE NUMBER:</div>
                                @for ($i = 0; $i < 10; $i++)
                                    <span class="dbox-sm">{!! $landlineDigits[$i] === ' ' ? '&nbsp;' : e($landlineDigits[$i]) !!}</span>
                                @endfor
                            </td>
                        </tr>
                    </table>
                </div>

                {{-- DOB & Place of Birth --}}
                <div style="border-bottom: 0.8px solid #000;">
                    <table>
                        <tr>
                            <td style="width: 45%; padding: 4px 5px; border-right: 0.8px solid #000; vertical-align: top;">
                                <div class="lbl" style="font-size: 5.8pt; margin-bottom: 3px;">DATE OF BIRTH:</div>
                                @for ($i = 0; $i < 8; $i++)
                                    <span class="dbox-sm">{!! $dobDigits[$i] === ' ' ? '&nbsp;' : e($dobDigits[$i]) !!}</span>
                                @endfor
                                <div style="font-size: 4.8pt; letter-spacing: 3px; margin-top: 2px;">&nbsp;M M D D Y Y Y Y</div>
                            </td>
                            <td style="width: 55%; padding: 4px 5px; vertical-align: top;">
                                <div class="lbl" style="font-size: 5.8pt;">PLACE OF BIRTH:</div>
                                <div class="uline" style="min-height: 11px; font-size: 6.5pt;">{{ $upper($form['place_of_birth_city'] ?? '') }}</div>
                                <div class="sub" style="font-size: 4.5pt;">MUNICIPALITY</div>
                                <div class="uline" style="min-height: 11px; font-size: 6.5pt;">{{ $upper(trim(($form['place_of_birth_province'] ?? '') . ($farmer->place_of_birth_country ? ', ' . $farmer->place_of_birth_country : ''))) }}</div>
                                <div class="sub" style="font-size: 4.5pt;">PROVINCE/STATE &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; COUNTRY</div>
                            </td>
                        </tr>
                    </table>
                </div>

                {{-- Religion, Civil Status, Spouse --}}
                <div style="padding: 4px 5px; border-bottom: 0.8px solid #000;">
                    <div style="font-size: 6.2pt; margin-bottom: 3px;">
                        <strong>RELIGION:</strong>
                        {!! $chk(str_contains($rel, 'christ') || str_contains($rel, 'catholic')) !!} Christianity &nbsp;
                        {!! $chk(str_contains($rel, 'islam') || str_contains($rel, 'muslim')) !!} Islam &nbsp;
                        {!! $chk($rel !== '' && !str_contains($rel, 'christ') && !str_contains($rel, 'catholic') && !str_contains($rel, 'islam') && !str_contains($rel, 'muslim') && $rel !== 'none') !!} Others, specify <span style="border-bottom: 0.7px solid #000; padding: 0 8px;">{{ $upper($form['religion_other'] ?? '') }}</span>
                    </div>
                    <div style="font-size: 6.2pt; margin-bottom: 4px;">
                        <strong>CIVIL STATUS:</strong>
                        {!! $chk($civil === 'single') !!} Single &nbsp;
                        {!! $chk($civil === 'married') !!} Married &nbsp;
                        {!! $chk(str_contains($civil, 'widow')) !!} Widowed &nbsp;
                        {!! $chk(str_contains($civil, 'separat')) !!} Separated
                    </div>
                    <table>
                        <tr>
                            <td style="width: 30%; font-size: 5.8pt; font-weight: 800; line-height: 1.1;">NAME OF SPOUSE<br>IF MARRIED:</td>
                            <td><div class="uline">{{ $spouseFull }}</div></td>
                        </tr>
                    </table>
                </div>

                {{-- Mother's Maiden Name --}}
                <div style="padding: 4px 5px; border-bottom: 0.8px solid #000;">
                    <table>
                        <tr>
                            <td style="width: 30%; font-size: 5.8pt; font-weight: 800; line-height: 1.1;">MOTHER'S<br>MAIDEN NAME:</td>
                            <td><div class="uline">{{ $motherFull }}</div></td>
                        </tr>
                    </table>
                </div>

                {{-- Household Head & Members --}}
                <div style="padding: 4px 5px;">
                    <div style="font-size: 6.2pt; margin-bottom: 3px;">
                        <strong>HOUSEHOLD HEAD?</strong> &nbsp;&nbsp;
                        {!! $chk(!empty($farmer->is_household_head)) !!} Yes &nbsp;&nbsp;
                        {!! $chk(empty($farmer->is_household_head)) !!} No
                    </div>
                    <div style="font-size: 6pt; margin-bottom: 2px;">
                        <em>If no, name of household head:</em>
                        <span style="border-bottom: 0.7px solid #000; padding: 0 12px; font-weight: 700;">{{ empty($farmer->is_household_head) ? $hhHeadName : '' }}</span>
                    </div>
                    <div style="font-size: 6pt; margin-bottom: 3px;">
                        <em>Relationship:</em>
                        <span style="border-bottom: 0.7px solid #000; padding: 0 16px; font-weight: 700;">{{ empty($farmer->is_household_head) ? $upper($farmer->relationship_to_household_head ?? '') : '' }}</span>
                    </div>
                    <div style="font-size: 6pt; margin-bottom: 2px;">
                        No. of living household members:
                        <span style="border-bottom: 0.7px solid #000; padding: 0 14px; font-weight: 700;">{{ $farmer->no_living_household_members ?? '' }}</span>
                    </div>
                    <div style="font-size: 6pt;">
                        No. of male: <span style="border-bottom: 0.7px solid #000; padding: 0 14px; font-weight: 700;">{{ $farmer->no_male_household_members ?? '' }}</span>
                        &nbsp;&nbsp;&nbsp;
                        No. of female: <span style="border-bottom: 0.7px solid #000; padding: 0 14px; font-weight: 700;">{{ $farmer->no_female_household_members ?? '' }}</span>
                    </div>
                </div>
            </td>

            {{-- RIGHT 50% --}}
            <td style="width: 50%; padding: 0; vertical-align: top;">
                {{-- Highest Formal Education (3 columns) --}}
                <div style="padding: 4px 5px; border-bottom: 0.8px solid #000;">
                    <div class="lbl" style="margin-bottom: 3px;">HIGHEST FORMAL EDUCATION:</div>
                    <table style="font-size: 5.8pt;">
                        <tr>
                            <td style="width: 34%; padding: 1px 0;">{!! $chk(str_contains($edu, 'pre')) !!} Pre-school</td>
                            <td style="width: 38%; padding: 1px 0;">{!! $chk(str_contains($edu, 'junior')) !!} Junior High School (K-12)</td>
                            <td style="width: 28%; padding: 1px 0;">{!! $chk(str_contains($edu, 'voc') || str_contains($edu, 'tech')) !!} Vocational</td>
                        </tr>
                        <tr>
                            <td style="padding: 1px 0;">{!! $chk(str_contains($edu, 'elem')) !!} Elementary</td>
                            <td style="padding: 1px 0;">{!! $chk(str_contains($edu, 'senior')) !!} Senior High School (K-12)</td>
                            <td style="padding: 1px 0;">{!! $chk(str_contains($edu, 'post') || str_contains($edu, 'master') || str_contains($edu, 'grad')) !!} Post-graduate</td>
                        </tr>
                        <tr>
                            <td style="padding: 1px 0;">{!! $chk($edu === 'high_school' || $edu === 'high school' || str_contains($edu, 'non k-12')) !!} High School (non K-12)</td>
                            <td style="padding: 1px 0;">{!! $chk(str_contains($edu, 'college') || str_contains($edu, 'bachelor')) !!} College</td>
                            <td style="padding: 1px 0;">{!! $chk($edu === '' || str_contains($edu, 'none')) !!} None</td>
                        </tr>
                    </table>
                </div>

                {{-- PWD --}}
                <div style="padding: 4px 5px; border-bottom: 0.8px solid #000; font-size: 6.2pt;">
                    <strong>PERSON WITH DISABILITY (PWD):</strong> &nbsp;&nbsp;
                    {!! $chk(($form['is_pwd'] ?? 'No') === 'Yes') !!} Yes &nbsp;&nbsp;
                    {!! $chk(($form['is_pwd'] ?? 'No') !== 'Yes') !!} No
                </div>

                {{-- 4Ps & IP --}}
                <div style="padding: 4px 5px; border-bottom: 0.8px solid #000; font-size: 6.2pt;">
                    <table>
                        <tr>
                            <td style="width: 55%;"><strong>4P's Beneficiary?</strong></td>
                            <td>{!! $chk(($form['is_4ps'] ?? 'No') === 'Yes') !!} Yes &nbsp;&nbsp; {!! $chk(($form['is_4ps'] ?? 'No') !== 'Yes') !!} No</td>
                        </tr>
                        <tr>
                            <td style="padding-top: 2px;">Member of an <strong>Indigenous Group?</strong></td>
                            <td style="padding-top: 2px;">{!! $chk(($form['is_ip'] ?? 'No') === 'Yes') !!} Yes &nbsp;&nbsp; {!! $chk(($form['is_ip'] ?? 'No') !== 'Yes') !!} No</td>
                        </tr>
                    </table>
                    <div style="margin-top: 3px; font-size: 6pt;">
                        <em>If yes, specify:</em>
                        <span style="border-bottom: 0.7px solid #000; padding: 0 18px; font-weight: 700;">{{ ($form['is_ip'] ?? 'No') === 'Yes' ? $upper($form['ip_group'] ?? '') : '' }}</span>
                    </div>
                </div>

                {{-- Government ID --}}
                <div style="padding: 4px 5px; border-bottom: 0.8px solid #000; font-size: 6.2pt;">
                    <div>
                        With <strong>Government ID?</strong> &nbsp;&nbsp;
                        {!! $chk($hasGovId) !!} Yes &nbsp;&nbsp;
                        {!! $chk(!$hasGovId) !!} No
                    </div>
                    <div style="margin-top: 2px; font-size: 6pt;">
                        <em>If yes, specify</em> <strong>ID Type:</strong>
                        <span style="border-bottom: 0.7px solid #000; padding: 0 14px; font-weight: 700;">{{ $upper($form['valid_id_type'] ?? '') }}</span>
                    </div>
                    <div style="margin-top: 2px; font-size: 6pt; padding-left: 36px;">
                        <strong>ID Number:</strong>
                        <span style="border-bottom: 0.7px solid #000; padding: 0 14px; font-weight: 700;">{{ $upper($form['valid_id_number'] ?? '') }}</span>
                    </div>
                </div>

                {{-- Farmers Association/Cooperative --}}
                <div style="padding: 4px 5px; border-bottom: 0.8px solid #000; font-size: 6.2pt;">
                    <div>
                        Member of any <strong>Farmers Association/Cooperative?</strong> &nbsp;
                        {!! $chk($hasOrg) !!} Yes &nbsp;
                        {!! $chk(!$hasOrg) !!} No
                    </div>
                    <div style="margin-top: 3px; font-size: 6pt;">
                        <em>If yes, specify:</em>
                        <span style="border-bottom: 0.7px solid #000; padding: 0 12px; font-weight: 700;">{{ $orgJoined }}</span>
                    </div>
                </div>

                {{-- Emergency Contact --}}
                <div style="padding: 4px 5px;">
                    <table>
                        <tr>
                            <td style="width: 36%; font-size: 5.6pt; font-weight: 800; line-height: 1.15;">PERSON TO NOTIFY IN<br>CASE OF EMERGENCY:</td>
                            <td><div class="uline">{{ $emergName }}</div></td>
                        </tr>
                        <tr>
                            <td style="font-size: 5.8pt; font-weight: 800; padding-top: 4px;">CONTACT NUMBER:</td>
                            <td style="padding-top: 4px;">
                                @for ($i = 0; $i < 11; $i++)
                                    <span class="dbox-sm">{!! $emergDigits[$i] === ' ' ? '&nbsp;' : e($emergDigits[$i]) !!}</span>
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
    <table style="border-bottom: 0.8px solid #000;">
        <tr>
            <td style="padding: 4px 6px; font-size: 6.5pt; font-weight: 800;">
                MAIN LIVELIHOOD &nbsp;&nbsp;&nbsp;&nbsp;
                {!! $chk($liv === '' || (str_contains($liv, 'farmer') && !str_contains($liv, 'worker'))) !!} FARMER &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
                {!! $chk(str_contains($liv, 'worker') || str_contains($liv, 'labor')) !!} FARMWORKER/LABORER &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
                {!! $chk(str_contains($liv, 'fish')) !!} FISHERFOLK &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
                {!! $chk(str_contains($liv, 'youth')) !!} AGRI YOUTH
            </td>
        </tr>
    </table>

    {{-- 4-Column Livelihood Details --}}
    <table style="border-bottom: 0.8px solid #000;">
        <tr>
            {{-- For farmers --}}
            <td style="width: 28%; border-right: 0.8px solid #000; padding: 4px 5px; vertical-align: top; font-size: 6pt;">
                <div style="text-align: center; font-weight: 800; font-style: italic; text-decoration: underline; margin-bottom: 3px;">For farmers:</div>
                <div style="font-weight: 800; margin-bottom: 2px;">Type of Farming Activity</div>
                <div style="margin-bottom: 2px;">{!! $chk(str_contains($farmerAct, 'rice') || str_contains($farmerComms, 'rice')) !!} Rice</div>
                <div style="margin-bottom: 2px;">{!! $chk(str_contains($farmerAct, 'corn') || str_contains($farmerComms, 'corn')) !!} Corn</div>
                <div style="margin-bottom: 2px;">{!! $chk(str_contains($farmerAct, 'other')) !!} Other crops, please specify: <span style="border-bottom: 0.6px solid #000; padding: 0 6px;">{{ $upper($farmer->farmer_commodities ?? '') }}</span></div>
                <div style="margin-bottom: 2px;">{!! $chk(str_contains($farmerAct, 'livestock')) !!} Livestock, please specify: _____________</div>
                <div>{!! $chk(str_contains($farmerAct, 'poultry')) !!} Poultry, please specify: _______________</div>
            </td>

            {{-- For farmworkers --}}
            <td style="width: 22%; border-right: 0.8px solid #000; padding: 4px 5px; vertical-align: top; font-size: 6pt;">
                <div style="text-align: center; font-weight: 800; font-style: italic; text-decoration: underline; margin-bottom: 3px;">For farmworkers:</div>
                <div style="font-weight: 800; margin-bottom: 2px;">Kind of Work</div>
                <div style="margin-bottom: 2px;">{!! $chk(!empty($farmer->farmworker_land_preparation)) !!} Land Preparation</div>
                <div style="margin-bottom: 2px;">{!! $chk(!empty($farmer->farmworker_planting)) !!} Planting/Transplanting</div>
                <div style="margin-bottom: 2px;">{!! $chk(!empty($farmer->farmworker_cultivation)) !!} Cultivation</div>
                <div style="margin-bottom: 2px;">{!! $chk(!empty($farmer->farmworker_harvesting)) !!} Harvesting</div>
                <div>{!! $chk(!empty($farmer->farmworker_others)) !!} Others, please specify: {{ $upper($farmer->farmworker_others_specify ?? '') }}</div>
            </td>

            {{-- For fisherfolk --}}
            <td style="width: 26%; border-right: 0.8px solid #000; padding: 4px 5px; vertical-align: top; font-size: 5.8pt;">
                <div style="text-align: center; font-weight: 800; font-style: italic; text-decoration: underline; margin-bottom: 2px;">For fisherfolk:</div>
                <div style="font-size: 5pt; line-height: 1.15; margin-bottom: 3px;">
                    The Lending Conduit shall coordinate with the Bureau of Fisheries and Aquatic Resources (BFAR) in the issuance of a certification that the fisherfolk-borrower under PUNLA/PLEA is registered under the Municipal Registration (FishR).
                </div>
                <div style="font-weight: 800; margin-bottom: 2px;">Type of Fishing Activity</div>
                <table style="font-size: 5.6pt;">
                    <tr>
                        <td>{!! $chk(!empty($farmer->fisherfolk_fish_capture)) !!} Fish Capture</td>
                        <td>{!! $chk(!empty($farmer->fisherfolk_processing)) !!} Fish Processing</td>
                    </tr>
                    <tr>
                        <td>{!! $chk(!empty($farmer->fisherfolk_aquaculture)) !!} Aquaculture</td>
                        <td>{!! $chk(!empty($farmer->fisherfolk_vending)) !!} Fish Vending</td>
                    </tr>
                    <tr>
                        <td colspan="2">{!! $chk(!empty($farmer->fisherfolk_gleaning)) !!} Gleaning</td>
                    </tr>
                    <tr>
                        <td colspan="2">{!! $chk(!empty($farmer->fisherfolk_others)) !!} Others, please specify: {{ $upper($farmer->fisherfolk_others_specify ?? '') }}</td>
                    </tr>
                </table>
            </td>

            {{-- For agri youth --}}
            <td style="width: 24%; padding: 4px 5px; vertical-align: top; font-size: 5.7pt;">
                <div style="text-align: center; font-weight: 800; font-style: italic; text-decoration: underline; margin-bottom: 2px;">For agri youth:</div>
                <div style="font-size: 5pt; line-height: 1.15; margin-bottom: 3px;">
                    For the purposes of trainings, financial assistance, and other programs catered to the youth with involvement to any agriculture activity.
                </div>
                <div style="font-weight: 800; margin-bottom: 2px;">Type of involvement</div>
                <div style="margin-bottom: 1.5px;">{!! $chk(!empty($farmer->agri_youth_farming_household)) !!} part of a farming household</div>
                <div style="margin-bottom: 1.5px;">{!! $chk(!empty($farmer->agri_youth_formal_course)) !!} attending/attended formal agri-fishery related course</div>
                <div style="margin-bottom: 1.5px;">{!! $chk(!empty($farmer->agri_youth_participated)) !!} participated in any agricultural activity/program</div>
                <div>{!! $chk(!empty($farmer->agri_youth_others)) !!} others, specify: {{ $upper($farmer->agri_youth_others_specify ?? '') }}</div>
            </td>
        </tr>
    </table>

    {{-- Gross Annual Income --}}
    <table>
        <tr>
            <td style="padding: 4px 6px; font-size: 6.4pt;">
                <strong>Gross Annual Income Last Year:</strong> &nbsp;&nbsp;&nbsp;&nbsp;
                Farming: <span style="border-bottom: 0.7px solid #000; padding: 0 28px; font-weight: 700;">{{ $farmer->gross_annual_income_farming ? number_format((float)$farmer->gross_annual_income_farming, 2) : '' }}</span>
                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
                Non-farming: <span style="border-bottom: 0.7px solid #000; padding: 0 28px; font-weight: 700;">{{ $farmer->gross_annual_income_non_farming ? number_format((float)$farmer->gross_annual_income_non_farming, 2) : '' }}</span>
            </td>
        </tr>
    </table>
</div>

{{-- Tear-Off Client's Copy --}}
<div class="cut-line"></div>

<div class="outer-box" style="padding: 6px 8px;">
    <table>
        <tr>
            <td style="width: 15%; text-align: right; padding-right: 8px;">
                @if (file_exists($logoPath))
                    <img src="{{ $logoPath }}" alt="DA Logo" style="width: 34px; height: 34px;">
                @endif
            </td>
            <td style="width: 70%; text-align: center;">
                <div style="font-size: 8.5pt; font-weight: 800;">Registry System for Basic Sectors in Agriculture (RSBSA)</div>
                <div style="font-size: 10pt; font-weight: 900;">ENROLLMENT CLIENT'S COPY</div>
            </td>
            <td style="width: 15%;"></td>
        </tr>
    </table>

    <table style="margin-top: 6px;">
        <tr>
            <td style="width: 18%; font-size: 6.4pt; font-weight: 700; font-style: italic;">Reference Number:</td>
            <td>
                @for ($i = 0; $i < 15; $i++)
                    <span class="dbox-sm">{!! $refChars[$i] === ' ' ? '&nbsp;' : e($refChars[$i]) !!}</span>@if (in_array($i, [1, 3, 5, 8], true))<span style="padding: 0 1px;">-</span>@endif
                @endfor
                <div style="font-size: 4.5pt; margin-top: 1px;">REGION &nbsp;&nbsp;&nbsp; PROVINCE &nbsp;&nbsp;&nbsp; CITY/MUNI &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; BARANGAY</div>
            </td>
        </tr>
    </table>

    <table style="margin-top: 8px;">
        <tr>
            <td style="width: 50%; padding-right: 10px;">
                <div class="uline">{{ $upper($form['surname'] ?? '') }}</div>
                <div class="sub" style="font-weight: 800;">SURNAME</div>
            </td>
            <td style="width: 50%; padding-left: 10px;">
                <div class="uline">{{ $upper($form['first_name'] ?? '') }}</div>
                <div class="sub" style="font-weight: 800;">FIRST NAME</div>
            </td>
        </tr>
        <tr>
            <td style="padding-right: 10px; padding-top: 6px;">
                <div class="uline">{{ !empty($form['no_middle_name']) ? '' : $upper($form['middle_name'] ?? '') }}</div>
                <div class="sub" style="font-weight: 800;">MIDDLE NAME</div>
            </td>
            <td style="padding-left: 10px; padding-top: 6px;">
                <div class="uline">{{ !empty($form['no_extension_name']) ? '' : $upper($form['extension_name'] ?? '') }}</div>
                <div class="sub" style="font-weight: 800;">EXTENSION NAME</div>
            </td>
        </tr>
    </table>
</div>
<div class="not-for-sale">THIS FORM IS NOT FOR SALE</div>

{{-- ════════════════════════════════════════════════════════════════════════
     PAGE 2: FARM PARCELS, OWNERSHIP/FARM TYPE REF, CONSENT, PRIVACY, SIGNATORIES
════════════════════════════════════════════════════════════════════════ --}}
<div class="page-break"></div>

<div class="outer-box">
    {{-- Top Row: No. of Farm Parcels & Rotation Farmers --}}
    <div style="padding: 5px 7px; border-bottom: 0.8px solid #000; font-size: 6.5pt;">
        <strong>No. of Farm Parcels:</strong> <span style="border-bottom: 0.7px solid #000; padding: 0 14px; font-weight: 700;">{{ $actualParcelCount ?: '' }}</span>
        &nbsp;&nbsp;&nbsp;
        <strong>Name of Farmer/s in Rotation:</strong>
        (P1) <span style="border-bottom: 0.7px solid #000; padding: 0 28px;">{{ $upper($parcels[0]['rotational_tiller_name'] ?? '') }}</span>
        (P2) <span style="border-bottom: 0.7px solid #000; padding: 0 28px;">{{ $upper($parcels[1]['rotational_tiller_name'] ?? '') }}</span>
        (P3) <span style="border-bottom: 0.7px solid #000; padding: 0 28px;">{{ $upper($parcels[2]['rotational_tiller_name'] ?? '') }}</span>
    </div>

    {{-- Farm Parcel Table --}}
    <table>
        <thead class="p-hdr">
            <tr>
                <th style="width: 5%;">FARM<br>PARCEL<br>NO.</th>
                <th style="width: 39%;">FARM LAND DESCRIPTION</th>
                <th style="width: 15%;">CROP/COMMODITY<br><span style="font-weight:400; font-size:5pt;">(Rice/Corn/HVC/Livestock/Poultry/Agri-fishery)<br>For Livestock &amp; Poultry (specify type of animal)</span></th>
                <th style="width: 7%;">SIZE (ha)</th>
                <th style="width: 8%;">NO. OF<br>HEAD<br><span style="font-weight:400; font-size:4.8pt;">(For Livestock and Poultry)</span></th>
                <th style="width: 8%;">FARM TYPE<br>**</th>
                <th style="width: 8%;">ORGANIC<br>PRACTITIONER<br>(Y/N)</th>
                <th style="width: 10%;">REMARKS</th>
            </tr>
        </thead>
        <tbody>
            @for ($i = 0; $i < 3; $i++)
                @php
                    $p = $parcels[$i] ?? [];
                    $own = strtolower((string) ($p['ownership_type'] ?? ''));
                    $pFarmType = !empty($p['commodity']) || !empty($p['total_area_ha']) ? $mapFarmType($p['farm_type'] ?? '') : '';
                @endphp
                <tr>
                    <td class="cell" rowspan="5" style="text-align: center; vertical-align: middle; font-size: 9pt; font-weight: 800;">{{ $i + 1 }}</td>
                    <td class="cell" rowspan="5" style="padding: 4px 5px; font-size: 5.9pt; line-height: 1.3;">
                        <div><strong>Farm Location:</strong> <span style="border-bottom: 0.7px solid #000; padding: 0 10px; font-weight: 700;">{{ $upper($p['barangay'] ?? '') }}</span></div>
                        <div class="sub" style="font-size: 4.6pt;">BARANGAY</div>
                        <div style="border-bottom: 0.7px solid #000; min-height: 11px; text-align: center; font-weight: 700;">{{ $upper($p['municipality_province'] ?? '') }}</div>
                        <div class="sub" style="font-size: 4.6pt;">CITY/MUNICIPALITY</div>

                        <table style="margin-top: 3px; font-size: 5.8pt;">
                            <tr>
                                <td style="width: 52%;"><strong>Total Farm Area (in hectares):</strong> <span style="border-bottom: 0.7px solid #000; padding: 0 6px; font-weight: 700;">{{ $p['total_area_ha'] ?? '' }}</span> ha</td>
                                <td style="width: 48%;"><strong>Within Ancestral Domain:</strong><br>{!! $chk(($p['within_ancestral_domain'] ?? '') === 'Yes') !!} Yes &nbsp; {!! $chk(($p['within_ancestral_domain'] ?? '') === 'No') !!} No</td>
                            </tr>
                            <tr>
                                <td style="padding-top: 2px;"><strong>Ownership Document No*:</strong> <span style="border-bottom: 0.7px solid #000; padding: 0 6px; font-weight: 700;">{{ $upper($p['ownership_doc_code'] ?? '') }}</span></td>
                                <td style="padding-top: 2px;"><strong>Agrarian Reform Beneficiary:</strong><br>{!! $chk(($p['is_arb'] ?? '') === 'Yes') !!} Yes &nbsp; {!! $chk(($p['is_arb'] ?? '') === 'No') !!} No</td>
                            </tr>
                        </table>

                        <div style="margin-top: 3px;"><strong>Ownership Type:</strong></div>
                        <div style="margin-top: 1px;">
                            {!! $chk(str_contains($own, 'owner')) !!} Registered Owner &nbsp;&nbsp;&nbsp;
                            {!! $chk($own !== '' && !str_contains($own, 'owner') && !str_contains($own, 'tenant') && !str_contains($own, 'lessee') && !str_contains($own, 'lease')) !!} Others: ___________
                        </div>
                        <div style="margin-top: 1px;">
                            {!! $chk(str_contains($own, 'tenant')) !!} Tenant (Name of Land Owner: <span style="border-bottom: 0.6px solid #000; padding: 0 8px;">{{ str_contains($own, 'tenant') ? $upper($p['land_owner_name'] ?? '') : '' }}</span>)
                        </div>
                        <div style="margin-top: 1px;">
                            {!! $chk(str_contains($own, 'lessee') || str_contains($own, 'lease')) !!} Lessee (Name of Land Owner: <span style="border-bottom: 0.6px solid #000; padding: 0 8px;">{{ (str_contains($own, 'lessee') || str_contains($own, 'lease')) ? $upper($p['land_owner_name'] ?? '') : '' }}</span>)
                        </div>
                    </td>
                    <td class="cell" style="height: 24px; text-align: center; font-weight: 700;">{{ $upper($p['commodity'] ?? '') }}</td>
                    <td class="cell" style="text-align: center; font-weight: 700;">{{ $p['size_ha'] ?? '' }}</td>
                    <td class="cell" style="text-align: center;">{{ $p['no_of_heads_trees'] ?? '' }}</td>
                    <td class="cell" style="text-align: center; font-weight: 700;">{{ $pFarmType }}</td>
                    <td class="cell" style="text-align: center; font-weight: 700;">{{ $upper($p['organic_agri'] ?? '') }}</td>
                    <td class="cell" style="font-size: 5.5pt;">{{ $upper($p['remarks'] ?? '') }}</td>
                </tr>
                @for ($r = 0; $r < 4; $r++)
                    <tr>
                        <td class="cell" style="height: 22px;">&nbsp;</td>
                        <td class="cell">&nbsp;</td>
                        <td class="cell">&nbsp;</td>
                        <td class="cell">&nbsp;</td>
                        <td class="cell">&nbsp;</td>
                        <td class="cell">&nbsp;</td>
                    </tr>
                @endfor
            @endfor
        </tbody>
    </table>

    {{-- Ownership Document * & Farm Type ** Reference --}}
    <table style="border-bottom: 0.8px solid #000;">
        <tr>
            <td style="width: 68%; border-right: 0.8px solid #000; padding: 4px 6px; vertical-align: top; font-size: 5.8pt; line-height: 1.25;">
                <div style="font-weight: 800; font-size: 6.5pt; margin-bottom: 2px;">OWNERSHIP DOCUMENT *</div>
                <table>
                    <tr>
                        <td style="width: 48%; vertical-align: top;">
                            1. Certificate of Land Transfer<br>
                            2. Emancipation Patent<br>
                            3. Individual Certificate of Land Ownership Award (CLOA)<br>
                            4. Collective CLOA<br>
                            5. Co-ownership CLOA
                        </td>
                        <td style="width: 52%; vertical-align: top;">
                            6. Agricultural sales patent<br>
                            7. Homestead patent<br>
                            8. Free Patent<br>
                            9. Certificate of Title or Regular Title<br>
                            10. Certificate of Ancestral Domain Title<br>
                            11. Certificate of Ancestral Land Title<br>
                            12. Tax Declaration<br>
                            13. Others (e.g. Barangay Certification)
                        </td>
                    </tr>
                </table>
            </td>
            <td style="width: 32%; padding: 4px 6px; vertical-align: top; font-size: 6pt; line-height: 1.3;">
                <div style="font-weight: 800; font-size: 6.5pt; text-align: center; margin-bottom: 3px;">FARM TYPE **</div>
                1 - Irrigated<br>
                2 - Rainfed Upland<br>
                3 - Rainfed Lowland<br>
                <div style="margin-top: 6px; font-style: italic; font-size: 5.6pt;">(NOTE: not applicable to agri-fishery)</div>
            </td>
        </tr>
    </table>

    {{-- Declaration --}}
    <div style="padding: 5px 8px; font-size: 6.2pt; text-align: center; border-bottom: 0.8px solid #000;">
        I hereby declare that all information indicated above are true and correct, and that they may be used by Department of Agriculture for the purposes of registration to the Registry System for Basic Sectors in Agriculture (RSBSA) and other legitimate interests of the Department pursuant to its mandates.
    </div>

    {{-- Applicant Signature (4 columns with black label bar) --}}
    <table>
        <tr>
            <td class="cell" style="width: 20%; height: 28px; text-align: center; font-weight: 700; vertical-align: bottom;">{{ $form['date_signed'] ?? now()->format('Y-m-d') }}</td>
            <td class="cell" style="width: 32%; text-align: center; font-weight: 700; vertical-align: bottom;">{{ $fullNameUpper }}</td>
            <td class="cell" style="width: 26%;">&nbsp;</td>
            <td class="cell" style="width: 22%;">&nbsp;</td>
        </tr>
        <tr style="background: #000; color: #fff;">
            <td style="border: 0.8px solid #000; text-align: center; font-weight: 800; font-size: 6pt; padding: 2px;">DATE</td>
            <td style="border: 0.8px solid #000; text-align: center; font-weight: 800; font-size: 6pt; padding: 2px;">PRINTED NAME OF APPLICANT</td>
            <td style="border: 0.8px solid #000; text-align: center; font-weight: 800; font-size: 6pt; padding: 2px;">SIGNATURE OF APPLICANT</td>
            <td style="border: 0.8px solid #000; text-align: center; font-weight: 800; font-size: 6pt; padding: 2px;">THUMBMARK</td>
        </tr>
    </table>

    {{-- VERIFIED TRUE AND CORRECT BY (3 columns) --}}
    <div style="padding: 4px 7px 2px 7px; font-size: 6.5pt; font-weight: 800;">VERIFIED TRUE AND CORRECT BY:</div>
    <table style="margin-bottom: 4px;">
        <tr>
            <td style="width: 34%; padding: 0 6px; vertical-align: top;">
                <div class="sig-line">{{ $upper($form['barangay_chairperson'] ?? '') }}</div>
                <div style="font-size: 4.8pt; text-align: center; color: #444; margin-top: 1px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                <div style="font-size: 5.2pt; text-align: center; font-weight: 800; line-height: 1.15;">
                    BARANGAY CHAIRMAN/ CITY / MUN. VETERINARIAN (LIVESTOCK) / MILL DISTRICT OFFICER (SUGARCANE) / IP LEADER / C/M/PARO (ARB)
                </div>
            </td>
            <td style="width: 33%; padding: 0 6px; vertical-align: top;">
                <div class="sig-line">{{ $upper($form['city_municipal_agriculturist'] ?? '') }}</div>
                <div style="font-size: 4.8pt; text-align: center; color: #444; margin-top: 1px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                <div style="font-size: 6.2pt; text-align: center; font-weight: 800;">
                    CITY/MUNICIPAL AGRICULTURE OFFICE
                </div>
            </td>
            <td style="width: 33%; padding: 0 6px; vertical-align: top;">
                <div class="sig-line">{{ $upper($form['cafc_mafc_chairperson'] ?? '') }}</div>
                <div style="font-size: 4.8pt; text-align: center; color: #444; margin-top: 1px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                <div style="font-size: 6.2pt; text-align: center; font-weight: 800;">
                    CAFC/MAFC CHAIRMAN
                </div>
            </td>
        </tr>
    </table>

    {{-- DATA PRIVACY POLICY --}}
    <div class="black-bar" style="text-align: center;">DATA PRIVACY POLICY</div>
    <div style="padding: 5px 8px; font-size: 6pt; text-align: justify; line-height: 1.3;">
        The collection of personal information is for documentation, planning, reporting and processing purposes in availing agricultural related interventions. Processed data shall only be shared to partner agencies for planning, reporting and other use in accordance to the mandate of the agency. This is in compliance with the Data Sharing Policy of the department.<br>
        You have the right to ask for a copy of your personal data that we hold about you as well as to ask for it to be corrected if you think it is wrong. To do so, please contact the Office of the City Agriculturist, Digos City.
    </div>
</div>
<div class="not-for-sale">THIS FORM IS NOT FOR SALE</div>

{{-- Bottom Tear-Off Verification Block (Client's Copy Back) --}}
<div class="outer-box" style="margin-top: 8px; padding: 6px 8px 8px 8px;">
    <div style="font-size: 6.5pt; font-weight: 800; margin-bottom: 12px;">VERIFIED TRUE AND CORRECT BY:</div>
    <table>
        <tr>
            <td style="width: 34%; padding: 0 6px; vertical-align: top;">
                <div class="sig-line">{{ $upper($form['barangay_chairperson'] ?? '') }}</div>
                <div style="font-size: 4.8pt; text-align: center; color: #444; margin-top: 1px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                <div style="font-size: 5.2pt; text-align: center; font-weight: 800; line-height: 1.15;">
                    BARANGAY CHAIRMAN/ CITY / MUN. VETERINARIAN (LIVESTOCK) / MILL DISTRICT OFFICER (SUGARCANE) / IP LEADER / C/M/PARO (ARB)
                </div>
            </td>
            <td style="width: 33%; padding: 0 6px; vertical-align: top;">
                <div class="sig-line">{{ $upper($form['city_municipal_agriculturist'] ?? '') }}</div>
                <div style="font-size: 4.8pt; text-align: center; color: #444; margin-top: 1px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                <div style="font-size: 6.2pt; text-align: center; font-weight: 800;">
                    CITY/MUNICIPAL AGRICULTURE OFFICE
                </div>
            </td>
            <td style="width: 33%; padding: 0 6px; vertical-align: top;">
                <div class="sig-line">{{ $upper($form['cafc_mafc_chairperson'] ?? '') }}</div>
                <div style="font-size: 4.8pt; text-align: center; color: #444; margin-top: 1px;">SIGNATURE ABOVE PRINTED NAME / DATE</div>
                <div style="font-size: 6.2pt; text-align: center; font-weight: 800;">
                    CAFC/MAFC CHAIRMAN
                </div>
            </td>
        </tr>
    </table>
</div>

</body>
</html>
