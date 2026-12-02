import React, { useState, useEffect, useRef } from "react";
import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa";
import { MdEmail, MdWeb, MdPhone } from "react-icons/md";
import { toast } from "react-toastify";
import '../AddRestaurant.css';
import NeshanMap from './NeshanMap';
import {
    Box,
    Button,
    FormControl,
    FormLabel,
    Input,
    Image,
    VStack,
    Container,
    Text,
    Checkbox,
    SimpleGrid,
    InputGroup,
    InputLeftElement,
    Select,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalCloseButton,
    ModalBody,
    ModalFooter,
    useDisclosure,
    useBreakpointValue,
} from "@chakra-ui/react";
import apiClient from "../services/api-client";
import { AddRestaurantByData, getCategory, UpdateRestaurantById } from "../hooks/api_v2/fetchCategory";

const AddRestaurant = ({ restaurant, isOpen, onClose }) => {
    const [name, setName] = useState("");
    const [file, setFile] = useState(null);
    const inputFile = useRef(null);
    const [preview, setPreview] = useState("");
    const [location, setLocation] = useState({ lat: 0, lng: 0 });
    const [deliver, setDeliver] = useState(false);
    const [takeaway, setTakeaway] = useState(false);
    const [serving, setServing] = useState(false);
    const [phone, setPhone] = useState("");
    const [facebook, setFacebook] = useState("");
    const [instagram, setInstagram] = useState("");
    const [whatsapp, setWhatsapp] = useState("");
    const [email, setEmail] = useState("");
    const [web, setWeb] = useState("");
    const [city, setCity] = useState("");
    const [longitude, setLongitude] = useState("");
    const [latitude, setLatitude] = useState("");
    const [district, setDistrict] = useState("");
    const [street, setStreet] = useState("");
    const [avenue, setAvenue] = useState("");
    const [postal_code, setPostalCode] = useState("");
    const [opening_time, setOpeningTime] = useState("");
    const [closing_time, setClosingTime] = useState("");
    const [working_days, setWorkingDays] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState("");
    const [categories, setCategories] = useState([]);

    const allDays = [
        "شنبه",
        "یکشنبه",
        "دوشنبه",
        "سه شنبه",
        "چهارشنبه",
        "پنجشنبه",
        "جمعه",
    ];

    const fetchCategories = async () => {
        try {
            const response = await getCategory();
            setCategories(response);
        } catch (error) {
            console.error("Failed to fetch categories:", error);
            toast.error("Failed to load categories.", {
                position: "top-right",
                autoClose: 5000,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
            });
        }
    };

    useEffect(() => {
        fetchCategories();
        if (restaurant) {
            fetch(restaurant.url)
                .then(async (res) => {
                    const blob = await res.blob(); // Convert response to a Blob
                    const myFile = new File([blob], 'image.jpeg', { type: blob.type });
                    setFile(myFile); // Update the state with the File object
                    // Use DataTransfer to programmatically set the file input value
                    const dataTransfer = new DataTransfer();
                    dataTransfer.items.add(myFile);
                    inputFile.current.files = dataTransfer.files;

                    // Optional: Set a preview
                    setPreview(URL.createObjectURL(blob));
                })
                .catch((error) => {
                    console.error("Error fetching the image:", error);
                });

            setName(restaurant.name)
            setPreview(restaurant.url)
            setDeliver(restaurant.deliver)
            setTakeaway(restaurant.takeaway)
            setServing(restaurant.serving)
            setPhone(restaurant.phone)
            setFacebook(restaurant.facebook)
            setInstagram(restaurant.instagram)
            setWhatsapp(restaurant.whatsapp)
            setEmail(restaurant.email)
            setWeb(restaurant.web)
            setCity(restaurant.city)
            setLongitude(restaurant.longitude)
            setLatitude(restaurant.latitude)
            setDistrict(restaurant.district)
            setStreet(restaurant.street)
            setAvenue(restaurant.avenue)
            setPostalCode(restaurant.postal_code)
            setOpeningTime(restaurant.opening_time)
            setClosingTime(restaurant.closing_time)
            setSelectedCategory(restaurant.category_id)

        }
    }, [restaurant]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFile(e.target.files[0]);
        }
    };

    const handleDayChange = (day) => {
        if (working_days.includes(day)) {
            setWorkingDays(working_days.filter((d) => d !== day));
        } else {
            setWorkingDays([...working_days, day]);
        }
    };

    const saveRestaurant = async (e) => {
        e.preventDefault();

        const formData = new FormData();
        if (file) {
            console.log('Uploading file...');
            formData.append('image', file);
        }
        formData.append('name', name)
        formData.append('latitude', latitude)
        formData.append('longitude', longitude)
        formData.append('deliver', deliver)
        formData.append('takeaway', takeaway)
        formData.append('serving', serving)
        formData.append('phone', phone)
        formData.append('facebook', facebook)
        formData.append('instagram', instagram)
        formData.append('whatsapp', whatsapp)
        formData.append('email', email)
        formData.append('web', web)
        formData.append('city', city)
        formData.append('district', district)
        formData.append('street', street)
        formData.append('avenue', avenue)
        formData.append('postal_code', postal_code)
        formData.append('opening_time', opening_time)
        formData.append('closing_time', closing_time)
        formData.append('working_days', working_days.join(","))
        formData.append('category_id', selectedCategory)

        try {
            let res = ''
            if (restaurant) {
                res = await UpdateRestaurantById(parseInt(restaurant.id), formData);
                toast.success(res, {
                    position: "top-right",
                    autoClose: 5000,
                    closeOnClick: true,
                    pauseOnHover: true,
                    draggable: true,
                });
            } else {
                res = await AddRestaurantByData(formData);
                toast.success(res, {
                    position: "top-right",
                    autoClose: 5000,
                    closeOnClick: true,
                    pauseOnHover: true,
                    draggable: true,
                });
            }

            window.location.reload();
        } catch (error) {
            toast.error("An error occurred while saving the restaurant.", {
                position: "top-right",
                autoClose: 5000,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
            });
        }
    };

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} size="5xl">
                <ModalOverlay />
                <ModalContent bg="gray.800" color="white">
                    <ModalHeader style={{ marginTop: "30px" }}>{restaurant ? "ویرایش رستوران" : "افزودن رستوران"}</ModalHeader>
                    <ModalCloseButton />

                    <ModalBody>
                        <Container maxW="container.xl" centerContent>
                            <Box p={6} shadow="xl" borderWidth="1px" borderRadius="lg" width="full" bg="gray.700">
                                <form onSubmit={saveRestaurant}>
                                    <SimpleGrid columns={{ base: 1, md: 2 }} spacing={10}>
                                        <VStack spacing={6} align="flex-start">
                                            {/* Column 1 Form Controls */}
                                            <FormControl isRequired>
                                                <FormLabel htmlFor="name">نام رستوران</FormLabel>
                                                <Input
                                                    id="name"
                                                    type="text"
                                                    value={name}
                                                    onChange={(e) => setName(e.target.value)}
                                                    borderColor="teal.300"
                                                    focusBorderColor="teal.500"
                                                    bg="gray.800"
                                                    color="white"
                                                />
                                            </FormControl>

                                            <FormControl isRequired>
                                                <FormLabel htmlFor="category">دسته بندی</FormLabel>
                                                <Select
                                                    id="category"
                                                    placeholder="انتخاب دسته بندی"
                                                    value={selectedCategory}
                                                    onChange={(e) => setSelectedCategory(e.target.value)}
                                                    borderColor="teal.300"
                                                    focusBorderColor="teal.500"
                                                    bg="gray.800"
                                                    color="white"
                                                >
                                                    {categories.map((category) => (
                                                        <option key={category.id} value={category.id}>
                                                            {category.name}
                                                        </option>
                                                    ))}
                                                </Select>
                                            </FormControl>

                                            <FormControl isRequired>
                                                <FormLabel htmlFor="opening_time">ساعت شروع خدمات</FormLabel>
                                                <Input
                                                    id="opening_time"
                                                    type="time"
                                                    value={opening_time}
                                                    onChange={(e) => setOpeningTime(e.target.value)}
                                                    borderColor="teal.300"
                                                    focusBorderColor="teal.500"
                                                    bg="gray.800"
                                                    color="white"
                                                />
                                            </FormControl>

                                            <FormControl isRequired>
                                                <FormLabel htmlFor="closing_time">ساعت پایان خدمات</FormLabel>
                                                <Input
                                                    id="closing_time"
                                                    type="time"
                                                    value={closing_time}
                                                    onChange={(e) => setClosingTime(e.target.value)}
                                                    borderColor="teal.300"
                                                    focusBorderColor="teal.500"
                                                    bg="gray.800"
                                                    color="white"
                                                />
                                            </FormControl>

                                            <FormControl>
                                                <FormLabel>روزهای کاری</FormLabel>
                                                {allDays.map((day) => (
                                                    <Checkbox
                                                        key={day}
                                                        isChecked={working_days.includes(day)}
                                                        onChange={() => handleDayChange(day)}
                                                        colorScheme="teal"
                                                    >
                                                        &nbsp;{day}&nbsp;
                                                    </Checkbox>
                                                ))}
                                            </FormControl>

                                            <FormControl display="flex" alignItems="center">
                                                <FormLabel htmlFor="deliver" mb="0">
                                                    سفارش غیر حضوری
                                                </FormLabel>
                                                <Checkbox
                                                    id="deliver"
                                                    isChecked={deliver}
                                                    onChange={(e) => setDeliver(e.target.checked)}
                                                    colorScheme="teal"
                                                />
                                            </FormControl>

                                            <FormControl display="flex" alignItems="center">
                                                <FormLabel htmlFor="takeaway" mb="0">
                                                    بیرون بر
                                                </FormLabel>
                                                <Checkbox
                                                    id="takeaway"
                                                    isChecked={takeaway}
                                                    onChange={(e) => setTakeaway(e.target.checked)}
                                                    colorScheme="teal"
                                                />
                                            </FormControl>

                                            <FormControl display="flex" alignItems="center">
                                                <FormLabel htmlFor="serving" mb="0">
                                                    حضور در رستوران
                                                </FormLabel>
                                                <Checkbox
                                                    id="serving"
                                                    isChecked={serving}
                                                    onChange={(e) => setServing(e.target.checked)}
                                                    colorScheme="teal"
                                                />
                                            </FormControl>

                                            <FormControl>
                                                <FormLabel htmlFor="file">عکس</FormLabel>
                                                <input
                                                    id="file"
                                                    type="file"
                                                    onChange={handleFileChange}
                                                    ref={inputFile}
                                                />
                                                {preview && <Image boxSize="150px" src={preview} alt="Preview" mt={2} />}
                                            </FormControl>

                                            <FormControl>
                                                <FormLabel>موقعیت</FormLabel>
                                                <FormLabel htmlFor="Latitude">Latitude</FormLabel>
                                                <Input
                                                    id="latitude"
                                                    type="text"
                                                    value={latitude}
                                                    onChange={(e) => setLatitude(e.target.value)}
                                                    borderColor="teal.300"
                                                    focusBorderColor="teal.500"
                                                    bg="gray.800"
                                                    color="white"
                                                />
                                                <FormLabel htmlFor="Longitude">Longitude</FormLabel>
                                                <Input
                                                    id="longitude"
                                                    type="text"
                                                    value={longitude}
                                                    onChange={(e) => setLongitude(e.target.value)}
                                                    borderColor="teal.300"
                                                    focusBorderColor="teal.500"
                                                    bg="gray.800"
                                                    color="white"
                                                />
                                            </FormControl>
                                        </VStack>

                                        <VStack spacing={6} align="flex-start">
                                            {/* Column 2 Form Controls */}
                                            <FormControl isRequired>
                                                <FormLabel htmlFor="city">شهر</FormLabel>
                                                <Input
                                                    id="city"
                                                    type="text"
                                                    value={city}
                                                    onChange={(e) => setCity(e.target.value)}
                                                    borderColor="teal.300"
                                                    focusBorderColor="teal.500"
                                                    bg="gray.800"
                                                    color="white"
                                                />
                                            </FormControl>

                                            <FormControl>
                                                <FormLabel htmlFor="district">منطقه</FormLabel>
                                                <Input
                                                    id="district"
                                                    type="text"
                                                    value={district}
                                                    onChange={(e) => setDistrict(e.target.value)}
                                                    borderColor="teal.300"
                                                    focusBorderColor="teal.500"
                                                    bg="gray.800"
                                                    color="white"
                                                />
                                            </FormControl>

                                            <FormControl>
                                                <FormLabel htmlFor="street">خیابان</FormLabel>
                                                <Input
                                                    id="street"
                                                    type="text"
                                                    value={street}
                                                    onChange={(e) => {
                                                        setStreet(e.target.value);
                                                    }}
                                                    borderColor="teal.300"
                                                    focusBorderColor="teal.500"
                                                    bg="gray.800"
                                                    color="white"
                                                />
                                            </FormControl>

                                            <FormControl>
                                                <FormLabel htmlFor="avenue">کوچه</FormLabel>
                                                <Input
                                                    id="avenue"
                                                    type="text"
                                                    value={avenue}
                                                    onChange={(e) => setAvenue(e.target.value)}
                                                    borderColor="teal.300"
                                                    focusBorderColor="teal.500"
                                                    bg="gray.800"
                                                    color="white"
                                                />
                                            </FormControl>

                                            <FormControl isRequired>
                                                <FormLabel htmlFor="postal_code">کد پستی</FormLabel>
                                                <Input
                                                    id="postal_code"
                                                    type="text"
                                                    value={postal_code}
                                                    onChange={(e) => setPostalCode(e.target.value)}
                                                    borderColor="teal.300"
                                                    focusBorderColor="teal.500"
                                                    bg="gray.800"
                                                    color="white"
                                                />
                                            </FormControl>

                                            <FormControl isRequired>
                                                <FormLabel htmlFor="phone">شماره تماس</FormLabel>
                                                <InputGroup>
                                                    <InputLeftElement pointerEvents="none">
                                                        <MdPhone color="gray.300" />
                                                    </InputLeftElement>
                                                    <Input
                                                        id="phone"
                                                        type="tel"
                                                        placeholder="شماره تماس"
                                                        value={phone}
                                                        onChange={(e) => setPhone(e.target.value)}
                                                        borderColor="teal.300"
                                                        focusBorderColor="teal.500"
                                                        bg="gray.800"
                                                        color="white"
                                                    />
                                                </InputGroup>
                                            </FormControl>

                                            <FormControl>
                                                <FormLabel htmlFor="facebook">فیسبوک</FormLabel>
                                                <InputGroup>
                                                    <InputLeftElement pointerEvents="none">
                                                        <FaFacebookF color="gray.300" />
                                                    </InputLeftElement>
                                                    <Input
                                                        id="facebook"
                                                        placeholder="فیسبوک"
                                                        value={facebook}
                                                        onChange={(e) => setFacebook(e.target.value)}
                                                        borderColor="teal.300"
                                                        focusBorderColor="teal.500"
                                                        bg="gray.800"
                                                        color="white"
                                                    />
                                                </InputGroup>
                                            </FormControl>

                                            <FormControl>
                                                <FormLabel htmlFor="instagram">اینستاگرام</FormLabel>
                                                <InputGroup>
                                                    <InputLeftElement pointerEvents="none">
                                                        <FaInstagram color="gray.300" />
                                                    </InputLeftElement>
                                                    <Input
                                                        id="instagram"
                                                        placeholder="اینستاگرام"
                                                        value={instagram}
                                                        onChange={(e) => setInstagram(e.target.value)}
                                                        borderColor="teal.300"
                                                        focusBorderColor="teal.500"
                                                        bg="gray.800"
                                                        color="white"
                                                    />
                                                </InputGroup>
                                            </FormControl>

                                            <FormControl>
                                                <FormLabel htmlFor="whatsapp">واتس اپ</FormLabel>
                                                <InputGroup>
                                                    <InputLeftElement pointerEvents="none">
                                                        <FaWhatsapp color="gray.300" />
                                                    </InputLeftElement>
                                                    <Input
                                                        id="whatsapp"
                                                        type="tel"
                                                        placeholder="واتس اپ"
                                                        value={whatsapp}
                                                        onChange={(e) => setWhatsapp(e.target.value)}
                                                        borderColor="teal.300"
                                                        focusBorderColor="teal.500"
                                                        bg="gray.800"
                                                        color="white"
                                                    />
                                                </InputGroup>
                                            </FormControl>

                                            <FormControl>
                                                <FormLabel htmlFor="email">ایمیل</FormLabel>
                                                <InputGroup>
                                                    <InputLeftElement pointerEvents="none">
                                                        <MdEmail color="gray.300" />
                                                    </InputLeftElement>
                                                    <Input
                                                        id="email"
                                                        type="email"
                                                        placeholder="ایمیل"
                                                        value={email}
                                                        onChange={(e) => setEmail(e.target.value)}
                                                        borderColor="teal.300"
                                                        focusBorderColor="teal.500"
                                                        bg="gray.800"
                                                        color="white"
                                                    />
                                                </InputGroup>
                                            </FormControl>

                                            <FormControl>
                                                <FormLabel htmlFor="web">وبسایت</FormLabel>
                                                <InputGroup>
                                                    <InputLeftElement pointerEvents="none">
                                                        <MdWeb color="gray.300" />
                                                    </InputLeftElement>
                                                    <Input
                                                        id="web"
                                                        type="text"
                                                        placeholder="وبسایت"
                                                        value={web}
                                                        onChange={(e) => setWeb(e.target.value)}
                                                        borderColor="teal.300"
                                                        focusBorderColor="teal.500"
                                                        bg="gray.800"
                                                        color="white"
                                                    />
                                                </InputGroup>
                                            </FormControl>
                                        </VStack>
                                    </SimpleGrid>

                                    <Box mt={6}>
                                        <Button type="submit" colorScheme="teal" width="full">
                                            {restaurant ? "ویرایش رستوران" : "افزودن رستوران"}
                                        </Button>
                                    </Box>
                                </form>
                            </Box>
                        </Container>
                    </ModalBody>

                    <ModalFooter>
                        <Button colorScheme="teal" onClick={onClose}>بستن</Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </>
    );
};

export default AddRestaurant;
