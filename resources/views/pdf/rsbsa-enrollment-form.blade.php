<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>RSBSA Enrollment Form (01-2024) - {{ strtoupper(trim(($form['first_name'] ?? '') . ' ' . ($form['surname'] ?? ''))) }}</title>
    <style>
        @page {
            size: 8.5in 13in;
            margin: 0.25in;
        }
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        body {
            font-family: Arial, Helvetica, sans-serif;
            font-size: 8pt;
            color: #000;
            background: #e5e7eb;
            line-height: 1.25;
        }
        .toolbar {
            position: sticky;
            top: 0;
            z-index: 50;
            background: #003725;
            color: #fff;
            padding: 10px 20px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        }
        .toolbar h1 {
            font-size: 13px;
            font-weight: 700;
        }
        .toolbar p {
            font-size: 11px;
            color: #b2da80;
        }
        .toolbar-actions {
            display: flex;
            gap: 8px;
        }
        .btn {
            border: none;
            border-radius: 6px;
            padding: 7px 14px;
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
        }
        .btn-primary {
            background: #82b03a;
            color: #fff;
        }
        .btn-primary:hover {
            background: #6f9830;
        }
        .btn-secondary {
            background: rgba(255,255,255,0.15);
            color: #fff;
        }
        .btn-secondary:hover {
            background: rgba(255,255,255,0.25);
        }
        .page {
            width: 8in;
            min-height: 12.2in;
            background: #fff;
            margin: 16px auto;
            padding: 12px 14px;
            box-shadow: 0 2px 12px rgba(0,0,0,0.15);
            position: relative;
        }
        .page-break {
            page-break-before: always;
            break-before: page;
        }
        @media print {
            body {
                background: #fff;
            }
            .toolbar {
                display: none !important;
            }
            .page {
                width: 100%;
                min-height: auto;
                margin: 0;
                padding: 0;
                box-shadow: none;
            }
        }

        /* Official RSBSA Form Styling */
        .rev-note {
            text-align: right;
            font-size: 6.5pt;
            color: #333;
            margin-bottom: 2px;
        }
        .header-grid {
            display: flex;
            justify-content: space-between;
            align-items: stretch;
            border: 1.5px solid #000;
            margin-bottom: 4px;
        }
        .header-left {
            flex: 1;
            padding: 6px 8px;
        }
        .header-title-row {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 4px;
        }
        .da-logo {
            width: 44px;
            height: 44px;
            object-fit: contain;
        }
        .header-subtitle {
            font-size: 8.5pt;
            font-weight: 700;
            letter-spacing: 0.3px;
        }
        .header-main-title {
            font-size: 15pt;
            font-weight: 800;
            letter-spacing: 0.2px;
        }
        .photo-box {
            width: 1.55in;
            border-left: 1.5px solid #000;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
            padding: 6px;
            font-size: 8pt;
            font-weight: 700;
        }
        .photo-box span {
            font-weight: 400;
            font-size: 7pt;
            margin-top: 8px;
        }
        .tx-row {
            display: flex;
            align-items: center;
            gap: 6px;
            margin-top: 3px;
            font-size: 7pt;
        }
        .tx-label {
            width: 95px;
            font-weight: 700;
        }
        .char-boxes {
            display: inline-flex;
            gap: 1px;
        }
        .char-box {
            width: 15px;
            height: 15px;
            border: 1px solid #000;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 7.5pt;
            font-weight: 700;
            text-transform: uppercase;
        }
        .instructions {
            font-size: 6.5pt;
            margin: 3px 0 4px;
        }
        .section-bar {
            background: #000;
            color: #fff;
            font-weight: 700;
            font-size: 8.5pt;
            padding: 2.5px 6px;
            letter-spacing: 0.4px;
            text-transform: uppercase;
        }
        table.rsbsa-table {
            width: 100%;
            border-collapse: collapse;
            border: 1px solid #000;
            margin-bottom: 4px;
        }
        table.rsbsa-table td,
        table.rsbsa-table th {
            border: 1px solid #000;
            padding: 3px 5px;
            vertical-align: top;
        }
        .field-value {
            font-size: 8.5pt;
            font-weight: 700;
            text-transform: uppercase;
            min-height: 13px;
            border-bottom: 1px solid #555;
            padding: 1px 2px;
        }
        .field-caption {
            font-size: 6pt;
            text-align: center;
            text-transform: uppercase;
            margin-top: 1px;
            color: #222;
        }
        .label-bold {
            font-size: 7pt;
            font-weight: 700;
            text-transform: uppercase;
        }
        .label-sub {
            font-size: 6.5pt;
            font-style: italic;
            color: #333;
        }
        .cb {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 11px;
            height: 11px;
            border: 1px solid #000;
            font-size: 8pt;
            font-weight: 800;
            line-height: 1;
            margin-right: 3px;
            vertical-align: middle;
        }
        .cb-item {
            display: inline-flex;
            align-items: center;
            margin-right: 10px;
            font-size: 7.2pt;
        }
        .grid-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
        }
        .grid-3 {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 6px;
        }
        .grid-4 {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr 1fr;
            gap: 6px;
        }
        .stub-divider {
            border-top: 1.5px dashed #000;
            margin: 6px 0 4px;
            padding-top: 4px;
        }
        .footer-note {
            text-align: center;
            font-size: 6.5pt;
            font-weight: 700;
            margin-top: 4px;
            letter-spacing: 0.4px;
        }
        .sig-line {
            border-top: 1px solid #000;
            margin-top: 22px;
            padding-top: 2px;
            text-align: center;
            font-size: 6pt;
        }
        .ref-list {
            font-size: 6.2pt;
            line-height: 1.3;
        }
        .parcel-table th {
            background: #f3f4f6;
            font-size: 6.8pt;
            text-align: center;
            font-weight: 700;
        }
    </style>
</head>
<body>
    @php
        $cb = fn ($cond) => $cond ? 'X' : '&nbsp;';
        $upper = fn ($val) => strtoupper((string) ($val ?? ''));
        $txChars = str_split(str_pad(preg_replace('/[^A-Za-z0-9]/', '', $upper($form['transaction_code'] ?? '')), 16, ' '));
        $rsbsaChars = str_split(str_pad(preg_replace('/[^A-Za-z0-9]/', '', $upper($form['rsbsa_number'] ?? '')), 15, ' '));
        $dobParts = !empty($form['date_of_birth']) ? explode('-', $form['date_of_birth']) : ['', '', ''];
        $dobY = str_split(str_pad($dobParts[0] ?? '', 4, ' '));
        $dobM = str_split(str_pad($dobParts[1] ?? '', 2, ' '));
        $dobD = str_split(str_pad($dobParts[2] ?? '', 2, ' '));
        $mobileDigits = str_split(str_pad(preg_replace('/[^0-9]/', '', (string) ($form['mobile_number'] ?? '')), 11, ' '));
        $sex = strtolower((string) ($form['sex'] ?? ''));
        $civil = strtolower((string) ($form['civil_status'] ?? ''));
        $edu = strtolower((string) ($form['highest_formal_education'] ?? ''));
        $rel = strtolower((string) ($form['religion'] ?? ''));
        $liv = strtolower((string) ($form['main_livelihood'] ?? 'farmer'));
    @endphp

    <!-- Print / Download Toolbar (Hidden in direct PDF download) -->
    @if (empty($isPdf))
    <div class="toolbar">
        <div>
            <h1>RSBSA Enrollment Form (Revised Version: 01-2024)</h1>
            <p>Farmer: {{ $upper(trim(($form['first_name'] ?? '') . ' ' . ($form['middle_name'] ?? '') . ' ' . ($form['surname'] ?? ''))) }} • RSBSA #: {{ $form['rsbsa_number'] ?: 'Unassigned' }}</p>
        </div>
        <div class="toolbar-actions">
            <button type="button" class="btn btn-primary" onclick="window.print()">Print / Save as PDF</button>
            <button type="button" class="btn btn-secondary" onclick="window.close()">Close</button>
        </div>
    </div>
    @endif

    <!-- ==================== PAGE 1 ==================== -->
    <div class="page">
        <div class="rev-note">REVISED VERSION: 01-2024</div>

        <!-- Official Header -->
        <div class="header-grid">
            <div class="header-left">
                <div class="header-title-row">
                    <img src="{{ !empty($isPdf) ? public_path('agroprofiler_logo.png') : asset('agroprofiler_logo.png') }}" alt="DA Logo" class="da-logo">
                    <div>
                        <div class="header-subtitle">REGISTRY SYSTEM FOR BASIC SECTORS IN AGRICULTURE</div>
                        <div class="header-main-title">RSBSA Enrollment Form</div>
                    </div>
                </div>

                <div style="font-size:7pt; font-weight:700; margin-top:4px;">TRANSACTION CODE:</div>
                <div class="tx-row">
                    <span class="tx-label">With PhilID / ePhilID? PCN:</span>
                    <span class="char-boxes">
                        @for ($i = 0; $i < 16; $i++)
                            <span class="char-box">{{ ($form['transaction_code_type'] ?? 'pcn') === 'pcn' ? ($txChars[$i] ?? '') : '' }}</span>
                        @endfor
                    </span>
                </div>
                <div class="tx-row">
                    <span class="tx-label">No PhilID / ePhilID? TRN:</span>
                    <span class="char-boxes">
                        @for ($i = 0; $i < 16; $i++)
                            <span class="char-box">{{ ($form['transaction_code_type'] ?? '') === 'trn' ? ($txChars[$i] ?? '') : '' }}</span>
                        @endfor
                    </span>
                </div>
            </div>
            <div class="photo-box" style="{{ !empty($farmer->picture_id) ? 'padding:2px;' : '' }}">
                @if (!empty($farmer->picture_id))
                    <img src="{{ !empty($isPdf) ? public_path(ltrim($farmer->picture_id, '/')) : $farmer->picture_id }}" alt="2x2 Photo" style="width:100%; height:100%; max-height:1.45in; object-fit:cover; display:block;">
                @else
                    <div>2x2<br>PICTURE</div>
                    <span>PHOTO TAKEN<br>WITHIN 6 MONTHS</span>
                @endif
            </div>
        </div>

        <div class="instructions">
            <strong>INSTRUCTIONS (PANUTO):</strong> Write in <strong>CAPITAL LETTERS</strong>. Put <strong>X</strong> on the box of your answer.
            <em>(Magsulat gamit ang MALALAKING LETRA. Lagyan ng X ang kahon ng iyong sagot.)</em>
        </div>

        <!-- PART 1: PERSONAL INFORMATION -->
        <div class="section-bar">PART 1: PERSONAL INFORMATION</div>
        <table class="rsbsa-table">
            <tr>
                <td colspan="2">
                    <div class="grid-2" style="margin-bottom:4px;">
                        <div>
                            <div class="field-value">{{ $upper($form['surname'] ?? '') }}</div>
                            <div class="field-caption"><strong>SURNAME</strong> (APELYIDO)</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['first_name'] ?? '') }}</div>
                            <div class="field-caption"><strong>FIRST NAME</strong> (PANGALAN)</div>
                        </div>
                    </div>
                    <div class="grid-3">
                        <div>
                            <div class="field-value">{{ !empty($form['no_middle_name']) ? '' : $upper($form['middle_name'] ?? '') }}</div>
                            <div class="field-caption"><strong>MIDDLE NAME</strong> (GITNANG PANGALAN)</div>
                            <div style="text-align:center; margin-top:2px;">
                                <span class="cb-item"><span class="cb">{!! $cb(!empty($form['no_middle_name'])) !!}</span> No Middle Name</span>
                            </div>
                        </div>
                        <div>
                            <div class="field-value">{{ !empty($form['no_extension_name']) ? '' : $upper($form['extension_name'] ?? '') }}</div>
                            <div class="field-caption"><strong>EXTENSION NAME</strong></div>
                            <div style="text-align:center; margin-top:2px;">
                                <span class="cb-item"><span class="cb">{!! $cb(!empty($form['no_extension_name'])) !!}</span> No Extension Name</span>
                            </div>
                        </div>
                        <div style="border-left:1px solid #000; padding-left:6px; display:flex; flex-direction:column; justify-content:center;">
                            <div class="label-bold" style="margin-bottom:4px;">SEX (KASARIAN):</div>
                            <div>
                                <span class="cb-item"><span class="cb">{!! $cb($sex === 'male') !!}</span> Male (Lalaki)</span>
                                <span class="cb-item"><span class="cb">{!! $cb($sex === 'female') !!}</span> Female (Babae)</span>
                            </div>
                        </div>
                    </div>
                </td>
            </tr>

            <!-- Permanent Address -->
            <tr>
                <td colspan="2">
                    <div class="label-bold">PERMANENT ADDRESS <span class="label-sub">(PERMANENTENG TIRAHAN)</span></div>
                    <div class="grid-3" style="margin-top:3px;">
                        <div>
                            <div class="field-value">{{ $upper($form['house_lot_purok'] ?? '') }}</div>
                            <div class="field-caption">HOUSE/LOT/BLDG NO./PUROK</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['street_sitio_subdivision'] ?? '') }}</div>
                            <div class="field-caption">STREET/SITIO/SUBDIVISION</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['barangay'] ?? '') }}</div>
                            <div class="field-caption">BARANGAY</div>
                        </div>
                    </div>
                    <div class="grid-3" style="margin-top:3px;">
                        <div>
                            <div class="field-value">{{ $upper($form['municipality_city'] ?? '') }}</div>
                            <div class="field-caption">CITY/MUNICIPALITY</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['province'] ?? '') }}</div>
                            <div class="field-caption">PROVINCE</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['region'] ?? '') }}</div>
                            <div class="field-caption">REGION</div>
                        </div>
                    </div>
                </td>
            </tr>

            <!-- Provincial Address (NCR only) -->
            <tr>
                <td colspan="2">
                    <div class="label-bold">Answer only if declared permanent address is in NCR <span class="label-sub">(PROVINCIAL ADDRESS / TIRAHAN SA LABAS NG NCR)</span></div>
                    <div class="grid-3" style="margin-top:3px;">
                        <div>
                            <div class="field-value">{{ $upper($form['prov_house_lot_purok'] ?? '') }}</div>
                            <div class="field-caption">HOUSE/LOT/BLDG NO./PUROK</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['prov_street_sitio_subdivision'] ?? '') }}</div>
                            <div class="field-caption">STREET/SITIO/SUBDIVISION</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['prov_barangay'] ?? '') }}</div>
                            <div class="field-caption">BARANGAY</div>
                        </div>
                    </div>
                    <div class="grid-3" style="margin-top:3px;">
                        <div>
                            <div class="field-value">{{ $upper($form['prov_municipality_city'] ?? '') }}</div>
                            <div class="field-caption">CITY/MUNICIPALITY</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['prov_province'] ?? '') }}</div>
                            <div class="field-caption">PROVINCE</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['prov_region'] ?? '') }}</div>
                            <div class="field-caption">REGION</div>
                        </div>
                    </div>
                </td>
            </tr>

            <!-- Birth / Mother's Maiden Name | Mobile Number -->
            <tr>
                <td style="width:52%;">
                    <div class="grid-2" style="margin-bottom:5px;">
                        <div>
                            <div class="label-bold">DATE OF BIRTH <span class="label-sub">(PETSA NG KAPANGANAKAN)</span></div>
                            <div style="margin-top:3px;">
                                <span class="char-boxes">
                                    <span class="char-box">{{ $dobM[0] ?? '' }}</span><span class="char-box">{{ $dobM[1] ?? '' }}</span>
                                    <span style="padding:0 2px;">-</span>
                                    <span class="char-box">{{ $dobD[0] ?? '' }}</span><span class="char-box">{{ $dobD[1] ?? '' }}</span>
                                    <span style="padding:0 2px;">-</span>
                                    <span class="char-box">{{ $dobY[0] ?? '' }}</span><span class="char-box">{{ $dobY[1] ?? '' }}</span><span class="char-box">{{ $dobY[2] ?? '' }}</span><span class="char-box">{{ $dobY[3] ?? '' }}</span>
                                </span>
                                <div class="field-caption" style="text-align:left;">M M - D D - Y Y Y Y</div>
                            </div>
                        </div>
                        <div>
                            <div class="label-bold">PLACE OF BIRTH <span class="label-sub">(LUGAR NG KAPANGANAKAN)</span></div>
                            <div class="field-value" style="margin-top:2px;">{{ $upper($form['place_of_birth_city'] ?? '') }}</div>
                            <div class="field-caption">CITY / MUNICIPALITY</div>
                            <div class="field-value" style="margin-top:2px;">{{ $upper($form['place_of_birth_province'] ?? '') }}</div>
                            <div class="field-caption">PROVINCE / STATE, COUNTRY</div>
                        </div>
                    </div>

                    <div class="label-bold" style="margin-top:4px;">MOTHER'S MAIDEN NAME <span class="label-sub">(PANGALAN NG INA SA PAGKADALAGA)</span></div>
                    <div class="grid-4" style="margin-top:2px;">
                        <div>
                            <div class="field-value">{{ $upper($form['mothers_maiden_first'] ?? '') }}</div>
                            <div class="field-caption">FIRST NAME</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['mothers_maiden_middle'] ?? '') }}</div>
                            <div class="field-caption">MIDDLE NAME</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['mothers_maiden_surname'] ?? '') }}</div>
                            <div class="field-caption">SURNAME</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['mothers_maiden_ext'] ?? '') }}</div>
                            <div class="field-caption">EXT NAME</div>
                        </div>
                    </div>
                </td>
                <td style="width:48%;">
                    <div class="label-bold">MOBILE NUMBER</div>
                    <div style="margin-top:3px; margin-bottom:5px;">
                        <span class="char-boxes">
                            @for ($i = 0; $i < 11; $i++)
                                <span class="char-box">{{ $mobileDigits[$i] ?? '' }}</span>
                            @endfor
                        </span>
                    </div>
                    <div style="font-size:6.8pt; margin-bottom:4px;">
                        <strong>DO YOU OWN THE MOBILE NUMBER WRITTEN ABOVE?</strong>
                        <span class="cb-item" style="margin-left:6px;"><span class="cb">{!! $cb(($form['owns_mobile'] ?? 'Yes') === 'Yes') !!}</span> Yes</span>
                        <span class="cb-item"><span class="cb">{!! $cb(($form['owns_mobile'] ?? '') === 'No') !!}</span> No</span>
                    </div>
                    <div class="label-sub" style="margin-bottom:2px;">If No, Full Name and relationship with owner of number:</div>
                    <div class="grid-2">
                        <div>
                            <div class="field-value">{{ $upper($form['mobile_owner_name'] ?? '') }}</div>
                            <div class="field-caption">FULL NAME</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['mobile_owner_relationship'] ?? '') }}</div>
                            <div class="field-caption">RELATIONSHIP</div>
                        </div>
                    </div>
                </td>
            </tr>

            <!-- Civil Status & RSBSA # | Highest Formal Education & Valid ID -->
            <tr>
                <td>
                    <div class="label-bold" style="margin-bottom:3px;">CIVIL STATUS <span class="label-sub">(Katayuang sibil)</span></div>
                    <div class="grid-2" style="margin-bottom:4px;">
                        <div>
                            <div style="margin-bottom:2px;"><span class="cb-item"><span class="cb">{!! $cb($civil === 'single') !!}</span> Single (Walang asawa)</span></div>
                            <div><span class="cb-item"><span class="cb">{!! $cb($civil === 'married') !!}</span> Married (Kasal)</span></div>
                        </div>
                        <div>
                            <div style="margin-bottom:2px;"><span class="cb-item"><span class="cb">{!! $cb(str_contains($civil, 'widow')) !!}</span> Widow/er (Balo)</span></div>
                            <div><span class="cb-item"><span class="cb">{!! $cb(str_contains($civil, 'separ')) !!}</span> Legally Separated (Hiwalay)</span></div>
                        </div>
                    </div>

                    <div class="label-bold" style="font-size:6.5pt;">Name of spouse if married:</div>
                    <div class="grid-4" style="margin-top:2px; margin-bottom:5px;">
                        <div>
                            <div class="field-value">{{ $upper($form['spouse_first'] ?? '') }}</div>
                            <div class="field-caption">FIRST NAME</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['spouse_middle'] ?? '') }}</div>
                            <div class="field-caption">MIDDLE NAME</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['spouse_surname'] ?? '') }}</div>
                            <div class="field-caption">SURNAME</div>
                        </div>
                        <div>
                            <div class="field-value">{{ $upper($form['spouse_ext'] ?? '') }}</div>
                            <div class="field-caption">EXT NAME</div>
                        </div>
                    </div>

                    <div style="display:flex; align-items:center; gap:6px; margin-bottom:5px;">
                        <div style="font-size:6.2pt; font-weight:700; width:75px;">RSBSA Number (if registered):</div>
                        <span class="char-boxes">
                            @for ($i = 0; $i < 15; $i++)
                                <span class="char-box" style="width:13px; height:14px;">{{ $rsbsaChars[$i] ?? '' }}</span>
                            @endfor
                        </span>
                    </div>

                    <div class="label-bold" style="margin-bottom:2px;">RELIGION <span class="label-sub">(Relihiyon)</span></div>
                    <div>
                        <span class="cb-item"><span class="cb">{!! $cb(str_contains($rel, 'christ') || str_contains($rel, 'catholic')) !!}</span> Christianity</span>
                        <span class="cb-item"><span class="cb">{!! $cb(str_contains($rel, 'islam')) !!}</span> Islam</span>
                        <span class="cb-item"><span class="cb">{!! $cb($rel !== '' && !str_contains($rel, 'christ') && !str_contains($rel, 'catholic') && !str_contains($rel, 'islam') && $rel !== 'none') !!}</span> Others</span>
                        <span class="cb-item"><span class="cb">{!! $cb($rel === 'none') !!}</span> None</span>
                    </div>
                </td>

                <td>
                    <div class="label-bold" style="margin-bottom:3px;">HIGHEST FORMAL EDUCATION <span class="label-sub">(PINAKAMATAAS NA ANTAS NG PINAG-ARALAN)</span></div>
                    <div class="grid-2" style="margin-bottom:6px;">
                        <div>
                            <div style="margin-bottom:2px;"><span class="cb-item"><span class="cb">{!! $cb(str_contains($edu, 'pre')) !!}</span> Pre-school</span></div>
                            <div style="margin-bottom:2px;"><span class="cb-item"><span class="cb">{!! $cb(str_contains($edu, 'elem')) !!}</span> Elementary</span></div>
                            <div style="margin-bottom:2px;"><span class="cb-item"><span class="cb">{!! $cb(str_contains($edu, 'high') && !str_contains($edu, 'junior') && !str_contains($edu, 'senior')) !!}</span> High School (non K-12)</span></div>
                            <div><span class="cb-item"><span class="cb">{!! $cb(str_contains($edu, 'junior')) !!}</span> Junior High School (K-12)</span></div>
                        </div>
                        <div>
                            <div style="margin-bottom:2px;"><span class="cb-item"><span class="cb">{!! $cb(str_contains($edu, 'senior')) !!}</span> Senior High School (K-12)</span></div>
                            <div style="margin-bottom:2px;"><span class="cb-item"><span class="cb">{!! $cb(str_contains($edu, 'college')) !!}</span> College</span></div>
                            <div style="margin-bottom:2px;"><span class="cb-item"><span class="cb">{!! $cb(str_contains($edu, 'post')) !!}</span> Post-graduate</span></div>
                            <div>
                                <span class="cb-item"><span class="cb">{!! $cb(str_contains($edu, 'voc')) !!}</span> Vocational</span>
                                <span class="cb-item"><span class="cb">{!! $cb($edu === 'none') !!}</span> None</span>
                            </div>
                        </div>
                    </div>

                    <div style="border-top:1px solid #000; padding-top:4px;">
                        <div class="label-bold">SUBMITTED VALID PROOF OF IDENTITY <span class="label-sub">(ISINUMITENG KATIBAYAN NG PAGKATAO)</span></div>
                        <div style="margin-top:3px;">
                            <span style="font-size:6.8pt; font-weight:700;">ID/Document Type:</span>
                            <span style="border-bottom:1px solid #555; display:inline-block; min-width:150px; font-weight:700; text-transform:uppercase; padding:0 3px;">{{ $upper($form['valid_id_type'] ?? '') }}</span>
                        </div>
                        <div style="margin-top:4px;">
                            <span style="font-size:6.8pt; font-weight:700;">ID/Document Number:</span>
                            <span style="border-bottom:1px solid #555; display:inline-block; min-width:135px; font-weight:700; text-transform:uppercase; padding:0 3px;">{{ $upper($form['valid_id_number'] ?? '') }}</span>
                        </div>
                    </div>
                </td>
            </tr>

            <!-- IP / PWD / 4Ps -->
            <tr>
                <td>
                    <div class="label-bold">PART OF INDIGENOUS CULTURAL COMMUNITY (ICC) / INDIGENOUS PEOPLES (IPs)</div>
                    <div style="margin-top:3px;">
                        <span class="cb-item"><span class="cb">{!! $cb(($form['is_ip'] ?? '') === 'Yes') !!}</span> Yes</span>
                        <span class="cb-item"><span class="cb">{!! $cb(($form['is_ip'] ?? 'No') !== 'Yes') !!}</span> No</span>
                        <span style="font-size:6.8pt; font-weight:700;">If Yes, name of ICC/IP:</span>
                        <span style="border-bottom:1px solid #555; display:inline-block; min-width:110px; font-weight:700; text-transform:uppercase; padding:0 2px;">{{ $upper($form['ip_group'] ?? '') }}</span>
                    </div>
                </td>
                <td>
                    <div class="grid-2">
                        <div>
                            <div class="label-bold">PERSON WITH DISABILITY (PWD)</div>
                            <div style="margin-top:3px;">
                                <span class="cb-item"><span class="cb">{!! $cb(($form['is_pwd'] ?? '') === 'Yes') !!}</span> Yes</span>
                                <span class="cb-item"><span class="cb">{!! $cb(($form['is_pwd'] ?? 'No') !== 'Yes') !!}</span> No</span>
                            </div>
                        </div>
                        <div style="border-left:1px solid #000; padding-left:6px;">
                            <div class="label-bold">4Ps BENEFICIARY</div>
                            <div style="margin-top:3px;">
                                <span class="cb-item"><span class="cb">{!! $cb(($form['is_4ps'] ?? '') === 'Yes') !!}</span> Yes</span>
                                <span class="cb-item"><span class="cb">{!! $cb(($form['is_4ps'] ?? 'No') !== 'Yes') !!}</span> No</span>
                            </div>
                        </div>
                    </div>
                </td>
            </tr>

            <!-- Organizations -->
            <tr>
                <td colspan="2">
                    <div class="label-bold" style="margin-bottom:3px;">MEMBERSHIP IN FARMERS OR IRRIGATORS ASSOCIATION / COOPERATIVE / ORGANIZATION: FCA/IA/Organization Names:</div>
                    <div class="grid-3">
                        <div style="border:1px solid #555; padding:2px 4px; font-size:7.5pt; font-weight:700; min-height:17px;">1. {{ $upper($form['org_1'] ?? '') }}</div>
                        <div style="border:1px solid #555; padding:2px 4px; font-size:7.5pt; font-weight:700; min-height:17px;">2. {{ $upper($form['org_2'] ?? '') }}</div>
                        <div style="border:1px solid #555; padding:2px 4px; font-size:7.5pt; font-weight:700; min-height:17px;">3. {{ $upper($form['org_3'] ?? '') }}</div>
                    </div>
                </td>
            </tr>
        </table>

        <!-- PART 2: LIVELIHOOD PROFILE -->
        <div class="section-bar">PART 2: LIVELIHOOD PROFILE</div>
        <table class="rsbsa-table">
            <tr>
                <td style="padding:6px;">
                    <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:4px;">
                        <span class="cb-item" style="font-weight:700; font-size:8pt;"><span class="cb">{!! $cb($liv === 'farmer') !!}</span> FARMER (MAGSASAKA)</span>
                        <span class="cb-item" style="font-weight:700; font-size:8pt;"><span class="cb">{!! $cb(str_contains($liv, 'worker')) !!}</span> FARM WORKER (MANGGAGAWA SA SAKAHAN)</span>
                        <span class="cb-item" style="font-weight:700; font-size:8pt;"><span class="cb">{!! $cb(str_contains($liv, 'fisher')) !!}</span> FISHER (MANGINGISDA)</span>
                        <span class="cb-item" style="font-weight:700; font-size:8pt;"><span class="cb">{!! $cb(str_contains($liv, 'youth')) !!}</span> AGRI-YOUTH</span>
                    </div>
                    <div class="grid-3" style="font-size:6.2pt; font-style:italic; color:#333;">
                        <div>If you are a FARMER, proceed to PART 3 (Kung ikaw ay MAGSASAKA, sagutan ang PART 3).</div>
                        <div>If you are a FARM WORKER or FISHER, kindly request a CERTIFICATION AS FARM WORKER/FISHER from the City/Municipal Agriculture Office.</div>
                        <div>If you are an AGRI-YOUTH, proceed to PART 4 (Kung ikaw ay AGRI-YOUTH, sagutan ang PART 4).</div>
                    </div>
                </td>
            </tr>
        </table>

        <!-- Client's Copy Stub -->
        <div class="stub-divider">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
                <div style="flex:1;">
                    <div style="font-size:7.5pt; font-weight:700;">REGISTRY SYSTEM FOR BASIC SECTORS IN AGRICULTURE</div>
                    <div style="font-size:10pt; font-weight:800; margin-bottom:6px;">RSBSA Enrollment Stub: Client's Copy</div>
                    <div style="margin-bottom:4px;">
                        <span class="label-bold">NAME OF ENROLLEE:</span>
                        <span style="border-bottom:1px solid #000; display:inline-block; min-width:250px; font-weight:700; text-transform:uppercase; padding:0 4px;">
                            {{ $upper(trim(($form['first_name'] ?? '') . ' ' . ($form['middle_name'] ?? '') . ' ' . ($form['surname'] ?? '') . ' ' . ($form['extension_name'] ?? ''))) }}
                        </span>
                    </div>
                    <div>
                        <span class="label-bold">TRANSACTION CODE:</span>
                        <span style="border-bottom:1px solid #000; display:inline-block; min-width:200px; font-weight:700; text-transform:uppercase; padding:0 4px;">
                            {{ $upper($form['transaction_code'] ?? '') }}
                        </span>
                    </div>
                </div>
                <div style="width:2.6in; border:1px solid #000; padding:5px; font-size:6.2pt;">
                    Gamitin ang <strong>RSBSA Finder</strong> upang malaman kung ikaw ay matagumpay nang naka-rehistro sa RSBSA. Gamit ang Internet, puntahan ang website:<br>
                    <strong style="font-size:7pt;">finder-rsbsa.da.gov.ph</strong>
                </div>
            </div>
        </div>
        <div class="footer-note">THIS OFFICIAL RSBSA ENROLLMENT FORM IS NOT FOR SALE</div>
    </div>

    <!-- ==================== PAGE 2 ==================== -->
    <div class="page page-break">
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:5px;">
            <img src="{{ !empty($isPdf) ? public_path('agroprofiler_logo.png') : asset('agroprofiler_logo.png') }}" alt="DA Logo" style="width:28px; height:28px; object-fit:contain;">
            <div>
                <div style="font-size:7.5pt; font-weight:700;">REGISTRY SYSTEM FOR BASIC SECTORS IN AGRICULTURE</div>
                <div style="font-size:11pt; font-weight:800;">RSBSA Enrollment Form</div>
            </div>
        </div>

        <!-- PART 3: FARM PARCEL INFORMATION -->
        <div class="section-bar">PART 3: FARM PARCEL INFORMATION</div>
        <table class="rsbsa-table parcel-table">
            <thead>
                <tr>
                    <th style="width:36%;">FARM PARCEL DESCRIPTION</th>
                    <th style="width:14%;">CROPPING SCHEDULE<br>(Ex: Jan-Mar)</th>
                    <th style="width:17%;">COMMODITY</th>
                    <th style="width:9%;">SIZE (HA)</th>
                    <th style="width:9%;">NO. OF HEADS / TREES</th>
                    <th style="width:9%;">FARM TYPE<br>(1-4 / N/A)</th>
                    <th style="width:6%;">Organic Agri?<br>(Y/N)</th>
                </tr>
            </thead>
            <tbody>
                @foreach (($form['parcels'] ?? []) as $index => $parcel)
                    @php
                        $ownType = strtolower((string) ($parcel['ownership_type'] ?? ''));
                    @endphp
                    <tr>
                        <td style="font-size:6.8pt;">
                            <div style="font-weight:700; margin-bottom:2px;">
                                {{ $index + 1 }}. FARM LOCATION:
                                <span style="border-bottom:1px solid #555; padding:0 3px;">{{ $upper($parcel['barangay'] ?? '') }}</span>
                            </div>
                            <div style="margin-bottom:2px;">
                                <span style="color:#444;">City/Municipality, Province:</span>
                                <strong style="border-bottom:1px solid #555; padding:0 3px;">{{ $upper($parcel['municipality_province'] ?? '') }}</strong>
                            </div>
                            <div style="margin-bottom:2px;">
                                <strong>TOTAL PARCEL AREA (Ha):</strong>
                                <span style="border-bottom:1px solid #555; padding:0 4px; font-weight:700;">{{ $parcel['total_area_ha'] ?? '' }}</span> ha
                            </div>
                            <div style="margin-bottom:2px;">
                                Within Ancestral Domain (AD):
                                <span class="cb-item"><span class="cb">{!! $cb(($parcel['within_ancestral_domain'] ?? '') === 'Yes') !!}</span> Yes</span>
                                <span class="cb-item"><span class="cb">{!! $cb(($parcel['within_ancestral_domain'] ?? '') === 'No') !!}</span> No</span>
                            </div>
                            <div style="margin-bottom:2px;">
                                Agrarian Reform Beneficiary (ARB):
                                <span class="cb-item"><span class="cb">{!! $cb(($parcel['is_arb'] ?? '') === 'Yes') !!}</span> Yes</span>
                                <span class="cb-item"><span class="cb">{!! $cb(($parcel['is_arb'] ?? '') === 'No') !!}</span> No</span>
                            </div>
                            <div style="margin-bottom:2px;">
                                <strong>Proof of Land Ownership / Agreement:</strong>
                                <span style="border-bottom:1px solid #555; padding:0 3px; font-weight:700;">{{ $upper($parcel['ownership_doc_code'] ?? '') }}</span>
                            </div>
                            <div style="margin-bottom:2px;">
                                <strong>Type of Ownership/Tenure:</strong><br>
                                <span class="cb-item"><span class="cb">{!! $cb(str_contains($ownType, 'owner')) !!}</span> Registered Owner</span>
                                <span class="cb-item"><span class="cb">{!! $cb(str_contains($ownType, 'lessee')) !!}</span> Lessee</span>
                                <span class="cb-item"><span class="cb">{!! $cb(str_contains($ownType, 'tenant')) !!}</span> Tenant</span>
                                <span class="cb-item"><span class="cb">{!! $cb(str_contains($ownType, 'other')) !!}</span> Others</span>
                            </div>
                            <div style="margin-bottom:2px;">
                                Name of Land Owner:
                                <strong style="border-bottom:1px solid #555; padding:0 3px;">{{ $upper($parcel['land_owner_name'] ?? '') }}</strong>
                            </div>
                            <div>
                                RSBSA Number: <strong>{{ $upper($parcel['owner_rsbsa_number'] ?? '') }}</strong>
                            </div>
                        </td>
                        <td style="text-align:center; font-weight:700;">{{ $upper($parcel['cropping_schedule'] ?? '') }}</td>
                        <td style="text-align:center; font-weight:700;">{{ $upper($parcel['commodity'] ?? '') }}</td>
                        <td style="text-align:center; font-weight:700;">{{ $parcel['size_ha'] ?? '' }}</td>
                        <td style="text-align:center; font-weight:700;">{{ $parcel['no_of_heads_trees'] ?? '' }}</td>
                        <td style="text-align:center; font-weight:700;">{{ $upper($parcel['farm_type'] ?? '') }}</td>
                        <td style="text-align:center; font-weight:700;">{{ $upper($parcel['organic_agri'] ?? '') }}</td>
                    </tr>
                    <tr>
                        <td colspan="7" style="background:#fafafa; font-size:6.8pt;">
                            <strong>ROTATIONAL TILLER:</strong>
                            Full Name: <span style="border-bottom:1px solid #555; display:inline-block; min-width:140px; font-weight:700;">{{ $upper($parcel['rotational_tiller_name'] ?? '') }}</span>
                            &nbsp;&nbsp;RSBSA Number: <span style="border-bottom:1px solid #555; display:inline-block; min-width:110px; font-weight:700;">{{ $upper($parcel['rotational_tiller_rsbsa'] ?? '') }}</span>
                            &nbsp;&nbsp;<strong>REMARKS:</strong> <span style="font-weight:700;">{{ $upper($parcel['remarks'] ?? '') }}</span>
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>

        <!-- Reference Legend Tables -->
        <table class="rsbsa-table" style="margin-bottom:5px;">
            <tr>
                <td style="width:34%;" class="ref-list">
                    <strong>ACCEPTED PROOF OF IDENTITY (ID/DOCUMENT)</strong><br>
                    • Birth Certificate &nbsp; • PhilID/National ID/e-PhilID &nbsp; • Passport<br>
                    • Driver's License &nbsp; • e-Card / UMID &nbsp; • SSS ID &nbsp; • PRC ID<br>
                    • IBP ID &nbsp; • NBI Clearance &nbsp; • Voter's ID &nbsp; • TIN ID<br>
                    • Pag-IBIG ID &nbsp; • Senior Citizen ID &nbsp; • PWD ID &nbsp; • Solo Parent ID<br>
                    • 4Ps ID &nbsp; • Postal ID &nbsp; • PhilHealth ID &nbsp; • City/Municipal/Barangay ID
                </td>
                <td style="width:46%;" class="ref-list">
                    <strong>ACCEPTED PROOF OF LAND OWNERSHIP / FARMING AGREEMENT</strong><br>
                    (a) Certificate of Land Transfer &nbsp; (b) Emancipation Patent &nbsp; (c) Individual CLOA<br>
                    (d) Collective CLOA &nbsp; (e) Co-ownership CLOA &nbsp; (f) Agricultural sales patent<br>
                    (g) Homestead patent &nbsp; (h) Free Patent &nbsp; (i) Certificate of Title or Regular Title<br>
                    (j) Certificate of Ancestral Domain Title &nbsp; (k) Certificate of Ancestral Land Title<br>
                    (l) Tax Declaration &nbsp; (m) Others (Barangay Certification, Lease or Tenancy Agreement)
                </td>
                <td style="width:20%;" class="ref-list">
                    <strong>FARM TYPE</strong><br>
                    1 - Irrigated<br>
                    2 - Rainfed Upland<br>
                    3 - Rainfed Lowland<br>
                    4 - Urban/Peri-Urban<br>
                    N/A - Not Applicable (for fisheries)
                </td>
            </tr>
        </table>

        <!-- PART 4: CONSENT DECLARATION AND DATA PRIVACY POLICY -->
        <div class="section-bar">PART 4: CONSENT DECLARATION AND DATA PRIVACY POLICY</div>
        <table class="rsbsa-table">
            <tr>
                <td colspan="3" style="font-size:6.8pt; text-align:center; padding:5px 8px;">
                    I hereby declare that all information indicated in this form are true, correct and complete, and that they may be used by the Department of Agriculture for the purposes of registration to the RSBSA and other legitimate interests of the Department pursuant to its mandates. I am fully aware that I can be held liable for any misdeclaration or intentional omission made herein pursuant to applicable laws and regulations.<br>
                    Furthermore, I hereby give consent to the Department of Agriculture to conduct validation activities on my declared farm parcels through the RSBSA Georeferencing Activity.
                </td>
            </tr>
            <tr>
                <td style="width:22%; text-align:center; padding-top:14px;">
                    <div style="font-weight:700; font-size:8pt;">{{ $form['date_signed'] ? date('M d, Y', strtotime($form['date_signed'])) : '' }}</div>
                    <div style="border-top:1px solid #000; margin-top:4px; padding-top:2px; font-size:6.5pt; font-weight:700;">DATE</div>
                </td>
                <td style="width:44%; text-align:center; padding-top:14px;">
                    <div style="font-weight:700; font-size:8pt;">{{ $upper(trim(($form['first_name'] ?? '') . ' ' . ($form['middle_name'] ?? '') . ' ' . ($form['surname'] ?? '') . ' ' . ($form['extension_name'] ?? ''))) }}</div>
                    <div style="border-top:1px solid #000; margin-top:4px; padding-top:2px; font-size:6.5pt; font-weight:700;">PRINTED NAME OF REGISTRANT</div>
                </td>
                <td style="width:34%; text-align:center; padding-top:14px;">
                    <div style="min-height:13px;"></div>
                    <div style="border-top:1px solid #000; margin-top:4px; padding-top:2px; font-size:6.5pt; font-weight:700;">SIGNATURE / THUMBMARK</div>
                </td>
            </tr>
        </table>

        <!-- VERIFIED TRUE AND CORRECT BY -->
        <div style="border:1px solid #000; padding:5px 8px; margin-bottom:5px;">
            <div class="label-bold" style="margin-bottom:4px;">VERIFIED TRUE AND CORRECT BY:</div>
            <div class="grid-4">
                <div>
                    <div style="text-align:center; font-weight:700; font-size:7pt; min-height:12px;">{{ $upper($form['barangay_chairperson'] ?? '') }}</div>
                    <div class="sig-line"><strong>Barangay Chairperson</strong> / ICC/IPS Leader / C/Mun Veterinarian</div>
                </div>
                <div>
                    <div style="text-align:center; font-weight:700; font-size:7pt; min-height:12px;">{{ $upper($form['cafc_mafc_chairperson'] ?? '') }}</div>
                    <div class="sig-line"><strong>City/Municipal Agri-Fishery Council (C/MAFC)</strong> Chairperson</div>
                </div>
                <div>
                    <div style="text-align:center; font-weight:700; font-size:7pt; min-height:12px;">{{ $upper($form['city_municipal_agriculturist'] ?? '') }}</div>
                    <div class="sig-line"><strong>City/Municipal Agriculturist (C/MA)</strong><br><em>required</em></div>
                </div>
                <div>
                    <div style="text-align:center; font-weight:700; font-size:7pt; min-height:12px;">{{ $upper($form['enumerator'] ?? '') }}</div>
                    <div class="sig-line"><strong>Enumerator</strong> (if administered)<br><em>required</em></div>
                </div>
            </div>
        </div>

        <!-- DATA PRIVACY POLICY NOTICE -->
        <div class="section-bar" style="text-align:center;">DATA PRIVACY POLICY NOTICE</div>
        <div style="border:1px solid #000; border-top:none; padding:5px 8px; font-size:6.6pt; text-align:center;">
            The collection of personal information is for documentation, planning, reporting, and policy-making in availing of agri-fishery related interventions. Processed data shall only be shared to partner agencies for planning, reporting and other use in accordance with the mandate of the agency. This is in compliance with the Data Sharing Policy of the Department. You have the right to exercise your data subject rights as enumerated under Sec. 16 of the Data Privacy Act of 2012. To do so, please email the Data Protection Officer at <strong>dpo@da.gov.ph</strong>.
        </div>

        <div class="footer-note">THIS OFFICIAL RSBSA ENROLLMENT FORM IS NOT FOR SALE</div>
    </div>
</body>
</html>
