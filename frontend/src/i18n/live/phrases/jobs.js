// Job titles of the sample contractor teams (backend/src/data/contractors_seed.csv).
// Generated from a word list; one per line: English|Telugu|Hindi
const RAW = `
3D Designer|3D డిజైనర్|3D डिज़ाइनर
AC Technician|AC టెక్నీషియన్|AC तकनीशियन
Access Control Technician|యాక్సెస్ కంట్రోల్ టెక్నీషియన్|एक्सेस कंट्रोल तकनीशियन
Acoustic Engineer|శబ్ద నియంత్రణ ఇంజనీర్|ध्वनिरोधी इंजीनियर
Acoustic Insulation Technician|శబ్ద నియంత్రణ ఇన్సులేషన్ టెక్నీషియన్|ध्वनिरोधी इन्सुलेशन तकनीशियन
Acoustic Supervisor|శబ్ద నియంత్రణ సూపర్‌వైజర్|ध्वनिरोधी सुपरवाइज़र
Alarm Technician|అలారం టెక్నీషియన్|अलार्म तकनीशियन
Aluminium Fabricator|అల్యూమినియం ఫ్యాబ్రికేటర్|एल्युमिनियम फ़ैब्रिकेटर
Aluminium Fitter|అల్యూమినియం ఫిట్టర్|एल्युमिनियम फ़िटर
Automation Engineer|ఆటోమేషన్ ఇంజనీర్|ऑटोमेशन इंजीनियर
Automation Supervisor|ఆటోమేషన్ సూపర్‌వైజర్|ऑटोमेशन सुपरवाइज़र
Bar Bender|బార్ బెండర్|बार बेंडर
Basement Technician|బేస్‌మెంట్ టెక్నీషియన్|बेसमेंट तकनीशियन
Batching Plant Operator|బ్యాచింగ్ ప్లాంట్ ఆపరేటర్|बैचिंग प्लांट ऑपरेटर
Bathroom Designer|బాత్రూమ్ డిజైనర్|बाथरूम डिज़ाइनर
Battery Technician|బ్యాటరీ టెక్నీషియన్|बैटरी तकनीशियन
Blind Installer|బ్లైండ్ ఇన్‌స్టాలర్|ब्लाइंड इंस्टॉलर
Block Work Mason|బ్లాక్ పని మేస్త్రి|ब्लॉक का काम करने वाले राजमिस्त्री
Borewell Engineer|బోర్‌వెల్ ఇంజనీర్|बोरवेल इंजीनियर
Breaker Operator|బ్రేకర్ ఆపరేటర్|ब्रेकर ऑपरेटर
Bricklayer|ఇటుకల మేస్త్రి|ईंट राजमिस्त्री
CCTV Installer|CCTV ఇన్‌స్టాలర్|CCTV इंस्टॉलर
CCTV Supervisor|CCTV సూపర్‌వైజర్|CCTV सुपरवाइज़र
Carpenter|వడ్రంగి|बढ़ई
Carpentry Supervisor|వడ్రంగి పని సూపర్‌వైజర్|बढ़ईगीरी सुपरवाइज़र
Casing Technician|కేసింగ్ టెక్నీషియన్|केसिंग तकनीशियन
Ceiling Installer|సీలింగ్ ఇన్‌స్టాలర్|सीलिंग इंस्टॉलर
Ceiling Supervisor|సీలింగ్ సూపర్‌వైజర్|सीलिंग सुपरवाइज़र
Chemical Applicator|రసాయన అప్లికేటర్|रसायन एप्लिकेटर
Civil Engineer|సివిల్ ఇంజనీర్|सिविल इंजीनियर
Civil Technician|సివిల్ టెక్నీషియన్|सिविल तकनीशियन
Cladding Installer|క్లాడింగ్ ఇన్‌స్టాలర్|क्लैडिंग इंस्टॉलर
Collection Operator|సేకరణ ఆపరేటర్|संग्रह ऑपरेटर
Concrete Engineer|కాంక్రీట్ ఇంజనీర్|कंक्रीट इंजीनियर
Concrete Pump Operator|కాంక్రీట్ పంప్ ఆపరేటర్|कंक्रीट पंप ऑपरेटर
Control Panel Technician|కంట్రోల్ ప్యానెల్ టెక్నీషియన్|कंट्रोल पैनल तकनीशियन
Countertop Installer|కౌంటర్‌టాప్ ఇన్‌స్టాలర్|काउंटरटॉप इंस्टॉलर
Crane Signalman|క్రేన్ సిగ్నల్‌మ్యాన్|क्रेन सिग्नलमैन
Curtain Installer|కర్టెన్ ఇన్‌స్టాలర్|पर्दा इंस्टॉलर
Curtain Wall Technician|కర్టెన్ గోడ టెక్నీషియన్|पर्दा दीवार तकनीशियन
Cutting Technician|కటింగ్ టెక్నీషియన్|कटिंग तकनीशियन
Debris Supervisor|శిథిలాల సూపర్‌వైజర్|मलबा सुपरवाइज़र
Deep Cleaning Technician|లోతైన శుభ్రత టెక్నీషియన్|गहरी सफ़ाई तकनीशियन
Demolition Engineer|కూల్చివేత ఇంజనీర్|तोड़फोड़ इंजीनियर
Dismantling Technician|విడదీసే టెక్నీషియన్|खोलने वाले तकनीशियन
Door Installer|తలుపు ఇన్‌స్టాలర్|दरवाज़ा इंस्टॉलर
Drainage Engineer|డ్రైనేజ్ ఇంజనీర్|ड्रेनेज इंजीनियर
Drainage Installer|డ్రైనేజ్ ఇన్‌స్టాలర్|ड्रेनेज इंस्टॉलर
Drainage Technician|డ్రైనేజ్ టెక్నీషియన్|ड्रेनेज तकनीशियन
Drilling Operator|డ్రిల్లింగ్ ఆపరేటర్|ड्रिलिंग ऑपरेटर
Drilling Supervisor|డ్రిల్లింగ్ సూపర్‌వైజర్|ड्रिलिंग सुपरवाइज़र
Drilling Technician|డ్రిల్లింగ్ టెక్నీషియన్|ड्रिलिंग तकनीशियन
Duct Installer|డక్ట్ ఇన్‌స్టాలర్|डक्ट इंस्टॉलर
Earthwork Engineer|మట్టి పని ఇంజనీర్|मिट्टी का काम इंजीनियर
Electric Sign Technician|ఎలక్ట్రిక్ సైన్ టెక్నీషియన్|इलेक्ट्रिक साइन तकनीशियन
Electrical Engineer|ఎలక్ట్రికల్ ఇంజనీర్|इलेक्ट्रिकल इंजीनियर
Electrical Supervisor|ఎలక్ట్రికల్ సూపర్‌వైజర్|इलेक्ट्रिकल सुपरवाइज़र
Electrical Technician|ఎలక్ట్రికల్ టెక్నీషియన్|इलेक्ट्रिकल तकनीशियन
Electrician|ఎలక్ట్రీషియన్|इलेक्ट्रीशियन
Equipment Technician|పరికరాల టెక్నీషియన్|उपकरण तकनीशियन
Erection Technician|ఎరెక్షన్ టెక్నీషియన్|इरेक्शन तकनीशियन
Excavation Supervisor|తవ్వకం సూపర్‌వైజర్|खुदाई सुपरवाइज़र
Excavation Worker|తవ్వకం కార్మికుడు|खुदाई मज़दूर
Excavator Operator|ఎక్స్‌కవేటర్ ఆపరేటర్|एक्सकेवेटर ऑपरेटर
Fabrication Supervisor|ఫ్యాబ్రికేషన్ సూపర్‌వైజర్|फ़ैब्रिकेशन सुपरवाइज़र
Fabricator|ఫ్యాబ్రికేటర్|फ़ैब्रिकेटर
Field Technician|ఫీల్డ్ టెక్నీషియన్|फ़ील्ड तकनीशियन
Filtration Technician|ఫిల్ట్రేషన్ టెక్నీషియన్|फ़िल्ट्रेशन तकनीशियन
Finishing Carpenter|ఫినిషింగ్ వడ్రంగి|फ़िनिशिंग बढ़ई
Finishing Painter|ఫినిషింగ్ పెయింటర్|फ़िनिशिंग पेंटर
Finishing Supervisor|ఫినిషింగ్ సూపర్‌వైజర్|फ़िनिशिंग सुपरवाइज़र
Finishing Worker|ఫినిషింగ్ కార్మికుడు|फ़िनिशिंग कारीगर
Fire Alarm Technician|అగ్నిమాపక అలారం టెక్నీషియన్|अग्निशमन अलार्म तकनीशियन
Fire Equipment Technician|అగ్నిమాపక పరికరాల టెక్నీషియన్|अग्निशमन उपकरण तकनीशियन
Fire Safety Engineer|అగ్నిమాపక భద్రత ఇంజనీర్|अग्निशमन सुरक्षा इंजीनियर
Fire Safety Supervisor|అగ్నిమాపక భద్రత సూపర్‌వైజర్|अग्निशमन सुरक्षा सुपरवाइज़र
Fitter|ఫిట్టర్|फ़िटर
Fixture Installer|ఫిక్చర్ ఇన్‌స్టాలర్|फ़िक्सचर इंस्टॉलर
Floor Cleaner|ఫ్లోర్ శుభ్రం చేసేవారు|फ़र्श सफ़ाईकर्मी
Floor Polisher|ఫ్లోర్ పాలిషర్|फ़र्श पॉलिश करने वाले
Flooring Supervisor|ఫ్లోరింగ్ సూపర్‌వైజర్|फ़्लोरिंग सुपरवाइज़र
Frame Installer|ఫ్రేమ్ ఇన్‌స్టాలర్|फ़्रेम इंस्टॉलर
Framing Installer|ఫ్రేమింగ్ ఇన్‌స్టాలర్|फ़्रेमिंग इंस्टॉलर
Fumigation Technician|ఫ్యూమిగేషన్ టెక్నీషియన్|धूमन तकनीशियन
Furniture Carpenter|ఫర్నిచర్ వడ్రంగి|फ़र्नीचर बढ़ई
Furniture Designer|ఫర్నిచర్ డిజైనర్|फ़र्नीचर डिज़ाइनर
GPS Technician|GPS టెక్నీషియన్|GPS तकनीशियन
Gardener|తోటమాలి|माली
Gas Engineer|గ్యాస్ ఇంజనీర్|गैस इंजीनियर
Gas Fitter|గ్యాస్ ఫిట్టర్|गैस फ़िटर
General Pest Technician|సాధారణ పురుగుల టెక్నీషియన్|सामान्य कीट तकनीशियन
Generator Supervisor|జనరేటర్ సూపర్‌వైజర్|जनरेटर सुपरवाइज़र
Generator Technician|జనరేటర్ టెక్నీషియన్|जनरेटर तकनीशियन
Geotechnical Engineer|భూసార ఇంజనీర్|भू-तकनीकी इंजीनियर
Glass Cleaner|గ్లాస్ శుభ్రం చేసేవారు|शीशा सफ़ाईकर्मी
Glass Fitter|గ్లాస్ ఫిట్టర్|शीशा फ़िटर
Glass Installer|గ్లాస్ ఇన్‌స్టాలర్|शीशा इंस्टॉलर
Glazing Supervisor|గ్లేజింగ్ సూపర్‌వైజర్|ग्लेज़िंग सुपरवाइज़र
Granite Installer|గ్రానైట్ ఇన్‌స్టాలర్|ग्रेनाइट इंस्टॉलर
Graphic Installer|గ్రాఫిక్ ఇన్‌స్టాలర్|ग्राफ़िक इंस्टॉलर
Grinder Operator|గ్రైండర్ ఆపరేటర్|ग्राइंडर ऑपरेटर
Gypsum Installer|జిప్సం ఇన్‌స్టాలర్|जिप्सम इंस्टॉलर
HVAC Engineer|HVAC ఇంజనీర్|HVAC इंजीनियर
HVAC Supervisor|HVAC సూపర్‌వైజర్|HVAC सुपरवाइज़र
Hardscape Worker|హార్డ్‌స్కేప్ కార్మికుడు|हार्डस्केप कारीगर
Hardware Fitter|హార్డ్‌వేర్ ఫిట్టర్|हार्डवेयर फ़िटर
Hardware Technician|హార్డ్‌వేర్ టెక్నీషియన్|हार्डवेयर तकनीशियन
Helper|సహాయకుడు|हेल्पर
Housekeeping Supervisor|హౌస్‌కీపింగ్ సూపర్‌వైజర్|हाउसकीपिंग सुपरवाइज़र
Hydrant Technician|హైడ్రాంట్ టెక్నీషియన్|हाइड्रेंट तकनीशियन
Installation Supervisor|ఇన్‌స్టాలేషన్ సూపర్‌వైజర్|इंस्टॉलेशन सुपरवाइज़र
Installation Technician|ఇన్‌స్టాలేషన్ టెక్నీషియన్|इंस्टॉलेशन तकनीशियन
Installer|ఇన్‌స్టాలర్|इंस्टॉलर
Insulation Engineer|ఇన్సులేషన్ ఇంజనీర్|इन्सुलेशन इंजीनियर
Insulation Installer|ఇన్సులేషన్ ఇన్‌స్టాలర్|इन्सुलेशन इंस्टॉलर
Interior Coordinator|ఇంటీరియర్ కోఆర్డినేటర్|इंटीरियर समन्वयक
Interior Designer|ఇంటీరియర్ డిజైనర్|इंटीरियर डिज़ाइनर
Interior Installer|ఇంటీరియర్ ఇన్‌స్టాలర్|इंटीरियर इंस्टॉलर
Inverter Technician|ఇన్వర్టర్ టెక్నీషియన్|इन्वर्टर तकनीशियन
IoT Technician|IoT టెక్నీషియన్|IoT तकनीशियन
Irrigation Technician|నీటిపారుదల టెక్నీషియన్|सिंचाई तकनीशियन
JCB Operator|JCB ఆపరేటర్|JCB ऑपरेटर
Kitchen Designer|కిచెన్ డిజైనర్|किचन डिज़ाइनर
Lab Technician|ల్యాబ్ టెక్నీషియన్|लैब तकनीशियन
Landscape Designer|ల్యాండ్‌స్కేప్ డిజైనర్|लैंडस्केप डिज़ाइनर
Landscape Supervisor|ల్యాండ్‌స్కేప్ సూపర్‌వైజర్|लैंडस्केप सुपरवाइज़र
Leak Detection Technician|లీకేజీ గుర్తింపు టెక్నీషియన్|रिसाव पहचान तकनीशियन
Leveling Technician|లెవెలింగ్ టెక్నీషియన్|लेवलिंग तकनीशियन
Lift Engineer|లిఫ్ట్ ఇంజనీర్|लिफ़्ट इंजीनियर
Lift Supervisor|లిఫ్ట్ సూపర్‌వైజర్|लिफ़्ट सुपरवाइज़र
Lighting Designer|లైటింగ్ డిజైనర్|लाइटिंग डिज़ाइनर
Lighting Technician|లైటింగ్ టెక్నీషియన్|लाइटिंग तकनीशियन
Loader Operator|లోడర్ ఆపరేటర్|लोडर ऑपरेटर
Machine Installer|మెషిన్ ఇన్‌స్టాలర్|मशीन इंस्टॉलर
Machine Operator|మెషిన్ ఆపరేటర్|मशीन ऑपरेटर
Machine Plaster Operator|మెషిన్ ప్లాస్టర్ ఆపరేటర్|मशीन प्लास्टर ऑपरेटर
Maintenance Technician|నిర్వహణ టెక్నీషియన్|रखरखाव तकनीशियन
Marble Installer|మార్బుల్ ఇన్‌స్టాలర్|संगमरमर इंस्टॉलर
Mason|మేస్త్రి|राजमिस्त्री
Masonry Supervisor|తాపీ పని సూపర్‌వైజర్|चिनाई सुपरवाइज़र
Measurement Technician|కొలతల టెక్నీషియన్|नाप-जोख तकनीशियन
Mechanical Engineer|మెకానికల్ ఇంజనీర్|मैकेनिकल इंजीनियर
Mechanical Supervisor|మెకానికల్ సూపర్‌వైజర్|मैकेनिकल सुपरवाइज़र
Mechanical Technician|మెకానికల్ టెక్నీషియన్|मैकेनिकल तकनीशियन
Modular Installer|మాడ్యులర్ ఇన్‌స్టాలర్|मॉड्यूलर इंस्टॉलर
Mosquito Control Technician|దోమల కంట్రోల్ టెక్నీషియన్|मच्छर कंट्रोल तकनीशियन
Motorized Blind Technician|మోటరైజ్డ్ బ్లైండ్ టెక్నీషియన్|मोटर वाले ब्लाइंड तकनीशियन
Mounting Technician|మౌంటింగ్ టెక్నీషియన్|माउंटिंग तकनीशियन
Network Technician|నెట్‌వర్క్ టెక్నీషియన్|नेटवर्क तकनीशियन
POP Worker|POP కార్మికుడు|POP कारीगर
PV Installer|PV ఇన్‌స్టాలర్|PV इंस्टॉलर
Painter|పెయింటర్|पेंटर
Painting Supervisor|పెయింటింగ్ సూపర్‌వైజర్|पेंटिंग सुपरवाइज़र
Panel Installer|ప్యానెల్ ఇన్‌స్టాలర్|पैनल इंस्टॉलर
Panel Technician|ప్యానెల్ టెక్నీషియన్|पैनल तकनीशियन
Paver Installer|పేవర్ ఇన్‌స్టాలర్|पेवर इंस्टॉलर
Paving Supervisor|పేవింగ్ సూపర్‌వైజర్|पेविंग सुपरवाइज़र
Pest Control Supervisor|పురుగుల కంట్రోల్ సూపర్‌వైజర్|कीट कंट्रोल सुपरवाइज़र
Pipe Fitter|పైప్ ఫిట్టర్|पाइप फ़िटर
Pipe Welder|పైప్ వెల్డర్|पाइप वेल्डर
Pipeline Supervisor|పైప్‌లైన్ సూపర్‌వైజర్|पाइपलाइन सुपरवाइज़र
Plantation Worker|మొక్కల పెంపకం కార్మికుడు|पौधारोपण कारीगर
Plasterer|ప్లాస్టరర్|प्लास्टर मिस्त्री
Plastering Supervisor|ప్లాస్టరింగ్ సూపర్‌వైజర్|प्लास्टरिंग सुपरवाइज़र
Plumber|ప్లంబర్|प्लंबर
Plumbing Engineer|ప్లంబింగ్ ఇంజనీర్|प्लंबिंग इंजीनियर
Plumbing Supervisor|ప్లంబింగ్ సూపర్‌వైజర్|प्लंबिंग सुपरवाइज़र
Plumbing Technician|ప్లంబింగ్ టెక్నీషియన్|प्लंबिंग तकनीशियन
Polisher|పాలిషర్|पॉलिश करने वाले
Pool Engineer|పూల్ ఇంజనీర్|पूल इंजीनियर
Pool Finishing Worker|పూల్ ఫినిషింగ్ కార్మికుడు|पूल फ़िनिशिंग कारीगर
Pool Supervisor|పూల్ సూపర్‌వైజర్|पूल सुपरवाइज़र
Programmer|ప్రోగ్రామర్|प्रोग्रामर
Project Coordinator|ప్రాజెక్ట్ కోఆర్డినేటర్|प्रोजेक्ट समन्वयक
Project Manager|ప్రాజెక్ట్ మేనేజర్|प्रोजेक्ट मैनेजर
Project Supervisor|ప్రాజెక్ట్ సూపర్‌వైజర్|प्रोजेक्ट सुपरवाइज़र
Pump Installer|పంప్ ఇన్‌స్టాలర్|पंप इंस्टॉलर
Pump Technician|పంప్ టెక్నీషియన్|पंप तकनीशियन
Putty Worker|పుట్టీ కార్మికుడు|पुट्टी कारीगर
Quantity Surveyor|క్వాంటిటీ సర్వేయర్|क्वांटिटी सर्वेयर
RCC Supervisor|RCC సూపర్‌వైజర్|RCC सुपरवाइज़र
RMC Supervisor|RMC సూపర్‌వైజర్|RMC सुपरवाइज़र
Rebar Cutter|రీబార్ కట్టర్|सरिया कटर
Rebar Supervisor|రీబార్ సూపర్‌వైజర్|सरिया सुपरवाइज़र
Recycling Worker|రీసైక్లింగ్ కార్మికుడు|रीसाइक्लिंग कारीगर
Refrigeration Technician|రిఫ్రిజిరేషన్ టెక్నీషియన్|रेफ़्रिजरेशन तकनीशियन
Rig Technician|రిగ్ టెక్నీషియన్|रिग तकनीशियन
Road Engineer|రోడ్ ఇంజనీర్|सड़क इंजीनियर
Rodent Control Technician|ఎలుకల కంట్రోల్ టెక్నీషియన్|चूहा कंट्रोल तकनीशियन
Roller Operator|రోలర్ ఆపరేటర్|रोलर ऑपरेटर
Roof Carpenter|పైకప్పు వడ్రంగి|छत बढ़ई
Roof Installer|పైకప్పు ఇన్‌స్టాలర్|छत इंस्टॉलर
Roofing Supervisor|రూఫింగ్ సూపర్‌వైజర్|छत सुपरवाइज़र
Safety Inspector|భద్రత ఇన్‌స్పెక్టర్|सुरक्षा निरीक्षक
Safety Officer|భద్రత ఆఫీసర్|सुरक्षा अधिकारी
Safety Technician|భద్రత టెక్నీషియన్|सुरक्षा तकनीशियन
Sanitary Fitter|శానిటరీ ఫిట్టర్|सैनिटरी फ़िटर
Scaffolder|పరంజా కట్టేవారు|मचान बांधने वाले
Scaffolding Supervisor|పరంజా సూపర్‌వైజర్|मचान सुपरवाइज़र
Screeding Worker|స్క్రీడింగ్ కార్మికుడు|स्क्रीडिंग कारीगर
Security Systems Engineer|సెక్యూరిటీ సిస్టమ్స్ ఇంజనీర్|सुरक्षा सिस्टम इंजीनियर
Security Technician|సెక్యూరిటీ టెక్నీషియన్|सुरक्षा तकनीशियन
Segregation Worker|వేరు చేసే కార్మికుడు|छंटाई कारीगर
Senior Carpenter|సీనియర్ వడ్రంగి|वरिष्ठ बढ़ई
Senior Mason|సీనియర్ మేస్త్రి|वरिष्ठ राजमिस्त्री
Senior Painter|సీనియర్ పెయింటర్|वरिष्ठ पेंटर
Senior Plasterer|సీనియర్ ప్లాస్టరర్|वरिष्ठ प्लास्टर मिस्त्री
Senior Scaffolder|సీనియర్ పరంజా కట్టేవారు|वरिष्ठ मचान बांधने वाले
Senior Surveyor|సీనియర్ సర్వేయర్|वरिष्ठ सर्वेयर
Service Technician|సర్వీస్ టెక్నీషియన్|सर्विस तकनीशियन
Sewer Technician|మురుగు టెక్నీషియన్|सीवर तकनीशियन
Sheet Installer|షీట్ ఇన్‌స్టాలర్|शीट इंस्टॉलर
Signage Designer|సైన్‌బోర్డ్ డిజైనర్|साइनबोर्ड डिज़ाइनर
Silicone Technician|సిలికాన్ టెక్నీషియన్|सिलिकॉन तकनीशियन
Site Cleaner|సైట్ శుభ్రం చేసేవారు|साइट सफ़ाईकर्मी
Site Engineer|సైట్ ఇంజనీర్|साइट इंजीनियर
Site Helper|సైట్ సహాయకుడు|साइट हेल्पर
Site Supervisor|సైట్ సూపర్‌వైజర్|साइट सुपरवाइज़र
Site Surveyor|సైట్ సర్వేయర్|साइट सर्वेयर
Site Worker|సైట్ కార్మికుడు|साइट मज़दूर
Smart Lighting Technician|స్మార్ట్ లైటింగ్ టెక్నీషియన్|स्मार्ट लाइटिंग तकनीशियन
Soil Testing Engineer|మట్టి టెస్టింగ్ ఇంజనీర్|मिट्टी जांच इंजीनियर
Solar Engineer|సోలార్ ఇంజనీర్|सोलर इंजीनियर
Solar Supervisor|సోలార్ సూపర్‌వైజర్|सोलर सुपरवाइज़र
Soundproofing Technician|సౌండ్‌ప్రూఫింగ్ టెక్నీషియన్|साउंडप्रूफ़िंग तकनीशियन
Spray Painter|స్ప్రే పెయింటర్|स्प्रे पेंटर
Sprinkler Technician|స్ప్రింక్లర్ టెక్నీషియన్|स्प्रिंकलर तकनीशियन
Steel Erector|స్టీల్ ఎరెక్టర్|स्टील इरेक्टर
Steel Fabricator|స్టీల్ ఫ్యాబ్రికేటర్|स्टील फ़ैब्रिकेटर
Steel Fixer|స్టీల్ ఫిక్సర్|स्टील फ़िक्सर
Steel Supervisor|స్టీల్ సూపర్‌వైజర్|स्टील सुपरवाइज़र
Structural Engineer|స్ట్రక్చరల్ ఇంజనీర్|स्ट्रक्चरल इंजीनियर
Structural Fitter|స్ట్రక్చరల్ ఫిట్టర్|स्ट्रक्चरल फ़िटर
Structure Installer|స్ట్రక్చర్ ఇన్‌స్టాలర్|स्ट्रक्चर इंस्टॉलर
Survey Assistant|సర్వే సహాయకుడు|सर्वे सहायक
Survey Engineer|సర్వే ఇంజనీర్|सर्वे इंजीनियर
Surveyor|సర్వేయర్|सर्वेयर
Tank Installer|ట్యాంక్ ఇన్‌స్టాలర్|टंकी इंस्टॉलर
Termite Technician|చెదపురుగుల టెక్నీషియన్|दीमक तकनीशियन
Terrace Technician|టెర్రస్ టెక్నీషియన్|छत तकनीशियन
Testing Technician|టెస్టింగ్ టెక్నీషియన్|जांच तकनीशियन
Thermal Insulation Technician|థర్మల్ ఇన్సులేషన్ టెక్నీషియన్|थर्मल इन्सुलेशन तकनीशियन
Tile Roofer|టైల్ రూఫర్|टाइल छत मिस्त्री
Tile Setter|టైల్ సెట్టర్|टाइल सेटर
Total Station Operator|టోటల్ స్టేషన్ ఆపరేటర్|टोटल स्टेशन ऑपरेटर
Track Installer|ట్రాక్ ఇన్‌స్టాలర్|ट्रैक इंस्टॉलर
UPS Technician|UPS టెక్నీషియన్|UPS तकनीशियन
UPVC Fabricator|UPVC ఫ్యాబ్రికేటర్|UPVC फ़ैब्रिकेटर
UPVC Installer|UPVC ఇన్‌స్టాలర్|UPVC इंस्टॉलर
Upholstery Worker|అప్హోల్స్టరీ కార్మికుడు|अपहोल्स्ट्री कारीगर
Vehicle Operator|వాహన ఆపరేటర్|वाहन ऑपरेटर
Ventilation Technician|వెంటిలేషన్ టెక్నీషియన్|वेंटिलेशन तकनीशियन
Wall Finishing Worker|గోడ ఫినిషింగ్ కార్మికుడు|दीवार फ़िनिशिंग कारीगर
Waste Collector|వ్యర్థాల సేకరించేవారు|कचरा संग्रहकर्ता
Waste Management Supervisor|వ్యర్థాల నిర్వహణ సూపర్‌వైజర్|कचरा प्रबंधन सुपरवाइज़र
Water Tank Engineer|నీటి ట్యాంక్ ఇంజనీర్|पानी टंकी इंजीनियर
Waterproofing Engineer|వాటర్‌ప్రూఫింగ్ ఇంజనీర్|वॉटरप्रूफ़िंग इंजीनियर
Waterproofing Technician|వాటర్‌ప్రూఫింగ్ టెక్నీషియన్|वॉटरप्रूफ़िंग तकनीशियन
Welder|వెల్డర్|वेल्डर
Window Installer|కిటికీ ఇన్‌స్టాలర్|खिड़की इंस्टॉलर
Wireman|వైర్‌మ్యాన్|वायरमैन
Wood Flooring Installer|చెక్క ఫ్లోరింగ్ ఇన్‌స్టాలర్|लकड़ी फ़्लोरिंग इंस्टॉलर
Workshop Supervisor|వర్క్‌షాప్ సూపర్‌వైజర్|वर्कशॉप सुपरवाइज़र
Busy|బిజీగా ఉన్నారు|व्यस्त
`

export default Object.fromEntries(
  RAW.trim()
    .split('\n')
    .map((line) => {
      const [en, te, hi] = line.split('|')
      return [en, [te, hi]]
    }),
)
