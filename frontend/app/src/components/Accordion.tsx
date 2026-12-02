import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import {
    Accordion,
    AccordionSummary,
    AccordionDetails,
    Checkbox,
    Typography,
    createTheme,
    ThemeProvider,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ProgressBar from './Progressbar';
import { Button, IconButton, Flex, Box } from "@chakra-ui/react"
import { getRestaurant } from "../hooks/api_v2/fetchCategory";
import { BsExclamationCircle } from "react-icons/bs"; // Import the exclamation mark icon

const AccordionMenu = ({ content, setAvarageType, avarageType, setDistances }) => {
    const [openIndex, setOpenIndex] = useState<number | null>(null);
    const [progress, setProgress] = useState<number | null>(null); // State for progress
    const theme = createTheme();

    const [longitude, setLongitude] = useState<string>('');
    const [latitude, setLatitude] = useState<string>('');
    const [isChecked, setIsChecked] = useState<boolean>(false);

    useEffect(() => {
        if (progress !== null) {
            searchItems();
        }
    }, [progress, isChecked]); // Proper dependency array for useEffect
    const handleExclamationClick = (contentId: string) => {
        // Logic for what happens when the exclamation mark button is clicked
        alert(contentId);
    };
    const searchItems = useCallback(() => {
        if (progress !== null) {
            if (!isChecked) {
                // Remove the type_id if unchecked
                setAvarageType((prev) =>
                    prev.filter((item) => item.type_id !== content.id)
                );
            } else {
                // Add or update the type_id and average
                setAvarageType((prev) => {
                    const existingItem = prev.find((item) => item.type_id === content.id);

                    if (existingItem && existingItem.avarage !== progress) {
                        return prev.map((item) =>
                            item.type_id === content.id ? { ...item, avarage: ((progress * 2) - 5) } : item
                        );
                    } else if (!existingItem) {
                        return [...prev, { type_id: content.id, avarage: progress }];
                    }
                    return prev; // No change needed
                });
            }
        }
    }, [progress, isChecked, content.id]);


    const getLocation = async () => {
        try {
            setLatitude('35.703733');
            setLongitude('51.4122479');
            let res = await getRestaurant();
            let distances = [];
            let max = 0;

            for (let i = 0; i < res.length; i++) {
                const element = res[i];
                let distance = await fetch(
                    `https://api.neshan.org/v4/direction?type=car&origin=35.703733,51.4122479&destination=${element.latitude},${element.longitude}&avoidTrafficZone=false&avoidOddEvenZone=false&alternative=false`,
                    {
                        headers: { 'Api-Key': 'service.b14eb2f3e8554f1e85cbc183e61b0bea' },
                    }
                );

                distance = await distance.json();
                let distanceValue = distance.routes[0].legs[0].distance.value;
                if (max < distanceValue) {
                    max = distanceValue;
                }
                distances.push({
                    restaurant_id: element.id,
                    distance: distanceValue,
                    scaled: 0
                });
            }

            let mainScale = max / 5;
            for (let j = 0; j < distances.length; j++) {
                distances[j].scaled =(parseFloat((distances[j].distance / mainScale).toFixed(2)) * 2 ) - 5;
            }

            setDistances({ id: content.id, distances });
        } catch (err) {
            console.log('Error fetching distances:', err);
        }
    };

    const onCheckBox = () => {
        setIsChecked(prevState => !prevState);
        if(!isChecked && openIndex === content.id || isChecked &&openIndex !== content.id)
        {toggleMenu(content.id)}
        // Trigger searchItems based on checkbox state
        searchItems();
        // Optionally fetch location if needed
        if (content.name == 'فاصله') {
            getLocation();
        }
    };

    const toggleMenu = (index: number) => {
        setOpenIndex(prevIndex => (prevIndex === index ? null : index));
    };

    return (
        <ThemeProvider theme={theme}>
            <Box minW="fit-content"  style={{ marginLeft: '20px' }}>
                <Accordion
                    key={content.id}
                    expanded={openIndex === content.id}
                    onChange={() => toggleMenu(content.id)} 
                    style={{  
                        borderRadius : "8px", paddingLeft:"11px", minWidth:"150px",
                        background: '#0e4063', color: 'white', alignContent: 'center' 
                    }}
                    color="primary"
                >
                    <AccordionSummary 
                        style={{ margin: '-10px'  }} expandIcon={<ExpandMoreIcon />}
                    >
                        <Checkbox
                            checked={isChecked}
                            id={content.id}
                            onClick={onCheckBox}
                            color="primary"
                        />
                        <Typography alignContent={'center'}>{content.name}</Typography>
                    </AccordionSummary>

                    <AccordionDetails  >
                        <div  style={{  display: 'flex', flexDirection: 'column'}}>
                                <div  id={content.c}>
                                    <Flex minW={"max-content"} >
                                         {!isChecked && (<text   style={{fontSize: "12px" ,color:"InfoText"  }}>
                                        - برای مقداردهی، تیک فعالسازی را بزنید.
                                      </text>)|| (
                                        <ProgressBar sendProgress={setProgress} />  )} 
                                        <IconButton
                                            icon={<BsExclamationCircle size={"16px"} color="#FFF4CC"/>}
                                            aria-label="Exclamation"
                                            variant="outline"   
                                            paddingRight={"6px"}
                                            size="lg"   
                                            onClick={() => handleExclamationClick(content.description)}  // Pass the content id to the handler 
                                        />
                                    </Flex>
                                </div>
                            {content.children && !isChecked && content.children.length > 0 && (
                                <>
                                    {content.children.map((child) => (
                                        <div style={{marginTop:"2px"}}>
                                        <AccordionMenu  key={child.id} content={child} setAvarageType={setAvarageType} avarageType={avarageType} setDistances={setDistances} />
                                        </div>
                                    ))}
                                </>
                            )}
                        </div>
                    </AccordionDetails>
                </Accordion>
            </Box>
        </ThemeProvider >
    );
};

export default AccordionMenu;
