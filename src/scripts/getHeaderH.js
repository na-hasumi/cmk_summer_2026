const getHeaderH = () => {
    const header = document.querySelector('header');
    return header ? header.offsetHeight : 0;
}

export default getHeaderH;
